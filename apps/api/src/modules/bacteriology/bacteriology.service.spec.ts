import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { BacterialMorphology, GramStatus, type Prisma } from '@prisma/client';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { BacteriologyService } from './bacteriology.service';

describe('BacteriologyService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: BacteriologyService;
  let prisma: PrismaService;

  // AgDR-LOCAL-0046 Stage 1 — reads are org+user scoped, with a `system:true` reference
  // catalog read-widened to every org. ORG is the caller org for most fixtures; ORG_B is
  // a second, independent lab used to prove cross-org isolation. USER is the caller.
  const ORG = 100n;
  const ORG_B = 200n;
  const USER = 1n;
  const moduleKey = 'bacteriology';

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      // Real resolver against the test DB — exercises the AgDR-LOCAL-0046 scoping
      // wiring end to end, not a stub.
      providers: [BacteriologyService, PrismaService, CollectionAccessResolver],
    }).compile();

    service = module.get(BacteriologyService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.bacterium.deleteMany();
    await prisma.collection.deleteMany();
  });

  const bacteriumFixture = (
    species = 'Staphylococcus aureus',
    extra: Partial<Prisma.BacteriumUncheckedCreateInput> = {},
  ): Prisma.BacteriumUncheckedCreateInput => ({
    species,
    // Org-stamped contribution so the org-scope read branch returns it.
    source: `org:${ORG}`,
    organizationId: ORG,
    gram: GramStatus.POSITIVE,
    catalase: true,
    oxydase: false,
    coagulase: true,
    morpho: BacterialMorphology.COCCI,
    ...extra,
  });

  // The platform reference catalog: a `system:true` collection read-widened to every org.
  const makeSystemCollection = () =>
    prisma.collection.create({
      data: {
        name: 'Bacteriology reference catalog',
        moduleId: moduleKey,
        system: true,
        // A system catalog still needs an owning org column (schema NOT NULL); it is
        // platform-owned. The `system` flag, not the org, drives the read-widening.
        organizationId: 0n,
      },
    });

  // A curated reference row REACHABLE by the caller-org write path: source not `org:*`,
  // but stamped with the caller org so `findEditable`'s own-org fast-path returns it and
  // the in-place-edit immutability guard (403) — not a 404 — fires. (A row filed only
  // into the non-editable system catalog would 404 the write path before the guard.)
  const makeReferenceRow = (species = 'Reference coccus') =>
    prisma.bacterium.create({
      data: bacteriumFixture(species, { source: 'curated', organizationId: ORG }),
    });

  // A platform reference row visible to an ORG-LESS caller: no org, filed into the
  // read-widened system catalog. The org-less read surfaces it via the collection branch.
  const makeSystemReferenceRow = async (species = 'Reference coccus') => {
    const system = await makeSystemCollection();
    return prisma.bacterium.create({
      data: bacteriumFixture(species, {
        source: 'curated',
        organizationId: null,
        collectionId: system.id,
      }),
    });
  };

  it('findAll returns all bacteria', async () => {
    await prisma.bacterium.create({ data: bacteriumFixture('Staph A') });
    await prisma.bacterium.create({
      data: bacteriumFixture('E. coli', {
        gram: GramStatus.NEGATIVE,
        catalase: true,
        coagulase: false,
      }),
    });
    const all = await service.findAll([ORG], USER);
    expect(all).toHaveLength(2);
  });

  it('findAll returns empty list if no bacteria exist', async () => {
    const all = await service.findAll([ORG], USER);
    expect(all).toHaveLength(0);
  });

  it('findById returns the bacterium', async () => {
    const created = await prisma.bacterium.create({ data: bacteriumFixture() });
    const found = await service.findById(created.id, [ORG], USER);
    expect(found.species).toBe('Staphylococcus aureus');
  });

  it('findById throws NotFoundException if not found', async () => {
    await expect(service.findById(99999n, [ORG], USER)).rejects.toThrow(NotFoundException);
  });

  it('search finds by species (case-insensitive)', async () => {
    await prisma.bacterium.create({
      data: bacteriumFixture('Staphylococcus aureus'),
    });
    await prisma.bacterium.create({
      data: bacteriumFixture('Escherichia coli', {
        gram: GramStatus.NEGATIVE,
        coagulase: false,
      }),
    });
    const results = await service.search('staphy', [ORG], USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.species).toBe('Staphylococcus aureus');
  });

  it('identifyByProfile scores by matching attributes', async () => {
    await prisma.bacterium.create({
      data: bacteriumFixture('Staph A', { catalase: true, coagulase: true }),
    });
    await prisma.bacterium.create({
      data: bacteriumFixture('E. coli', {
        gram: GramStatus.NEGATIVE,
        catalase: true,
        coagulase: false,
      }),
    });

    const results = await service.identifyByProfile(
      {
        catalase: true,
        coagulase: true,
      },
      [ORG],
      USER,
    );
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0]!.bacterium.species).toBe('Staph A');
    expect(results[0]!.score).toBeGreaterThanOrEqual(2);
  });

  it('identifyByProfile returns empty list if no matching attributes provided', async () => {
    await prisma.bacterium.create({ data: bacteriumFixture() });
    const results = await service.identifyByProfile({}, [ORG], USER);
    expect(results).toHaveLength(0);
  });

  it('identifyByApiCode finds by API code', async () => {
    await prisma.bacterium.create({
      data: {
        ...bacteriumFixture(),
        apiCodes: [{ gallery: 'API 20E', code: 'ABCDEF' }],
      },
    });
    const results = await service.identifyByApiCode('ABCDEF', [ORG], USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.species).toBe('Staphylococcus aureus');
  });

  it('identifyByApiCode returns empty list if code is unknown', async () => {
    await prisma.bacterium.create({ data: bacteriumFixture() });
    const results = await service.identifyByApiCode('XXXXXX', [ORG], USER);
    expect(results).toHaveLength(0);
  });

  // --- AgDR-LOCAL-0046 §3: server-authoritative source stamping --------------------

  it('create stamps source=org:<orgId> and ignores any client-supplied source', async () => {
    const created = await service.create(
      // No `source` field on the DTO, but prove a hostile client value is never read.
      {
        species: 'Org bacterium',
        source: 'curated',
      } as unknown as Parameters<BacteriologyService['create']>[0],
      ORG,
      USER,
    );
    expect(created.source).toBe(`org:${ORG}`);
    expect(created.organizationId).toBe(ORG);
  });

  // --- AgDR-LOCAL-0046 §3: reference rows are immutable to tenants -----------------

  it('update throws Forbidden on a reference row (source not org:*)', async () => {
    const reference = await makeReferenceRow();
    await expect(service.update(reference.id, { species: 'hijacked' }, ORG, USER)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('delete throws Forbidden on a reference row (source not org:*)', async () => {
    const reference = await makeReferenceRow();
    await expect(service.delete(reference.id, ORG, USER)).rejects.toThrow(ForbiddenException);
  });

  // --- AgDR-LOCAL-0046 Stage 1: org-less read sees the system catalog only ---------

  it('an org-less read (orgIds=[]) returns reference rows and NOT another org contribution', async () => {
    await makeSystemReferenceRow('Reference coccus');
    // A contribution owned by ORG — must NOT be visible to an org-less caller.
    await prisma.bacterium.create({ data: bacteriumFixture('Org A private bacterium') });

    const visible = await service.findAll([], USER);
    expect(visible.map((b) => b.species)).toEqual(['Reference coccus']);
  });

  it('identifyByApiCode for an org-less caller scopes to the reference catalog only', async () => {
    const system = await makeSystemCollection();
    await prisma.bacterium.create({
      data: bacteriumFixture('Reference coccus', {
        source: 'curated',
        organizationId: null,
        collectionId: system.id,
        apiCodes: [{ gallery: 'API 20E', code: 'REF123' }],
      }),
    });
    // An org contribution with the SAME api code — must NOT leak to an org-less caller.
    await prisma.bacterium.create({
      data: bacteriumFixture('Org A bacterium', {
        apiCodes: [{ gallery: 'API 20E', code: 'REF123' }],
      }),
    });

    const visible = await service.identifyByApiCode('REF123', [], USER);
    expect(visible.map((b) => b.species)).toEqual(['Reference coccus']);
  });

  it('identifyByApiCode for a caller with no orgs AND no system catalog returns [] (empty-array edge)', async () => {
    // Both the org branch and the collection branch are empty → the raw-SQL access scope
    // is omitted entirely (Prisma.join([]) would throw) and the method returns [].
    await prisma.bacterium.create({
      data: bacteriumFixture('Org A bacterium', {
        apiCodes: [{ gallery: 'API 20E', code: 'REF123' }],
      }),
    });
    const visible = await service.identifyByApiCode('REF123', [], USER);
    expect(visible).toHaveLength(0);
  });

  // --- AgDR-LOCAL-0046 Stage 1: cross-org isolation --------------------------------

  it('org A findAll excludes org B rows', async () => {
    await prisma.bacterium.create({ data: bacteriumFixture('Org A bacterium') });
    await prisma.bacterium.create({
      data: bacteriumFixture('Org B bacterium', {
        source: `org:${ORG_B}`,
        organizationId: ORG_B,
      }),
    });

    const aVisible = await service.findAll([ORG], USER);
    expect(aVisible.map((b) => b.species)).toEqual(['Org A bacterium']);
  });
});
