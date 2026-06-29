import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { FungusCategory, FungusType, type Prisma } from '@prisma/client';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { FungusTypeDto } from './dto/identify-fungus.dto';
import { MycologyService } from './mycology.service';

describe('MycologyService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: MycologyService;
  let prisma: PrismaService;

  // AgDR-LOCAL-0046 Stage 1 — reads are org+user scoped, with a `system:true` reference
  // catalog read-widened to every org. ORG is the caller org for most fixtures; ORG_B is
  // a second, independent lab used to prove cross-org isolation. USER is the caller.
  const ORG = 100n;
  const ORG_B = 200n;
  const USER = 1n;
  const moduleKey = 'mycology';

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      // Real resolver against the test DB — exercises the AgDR-LOCAL-0046 scoping
      // wiring end to end, not a stub.
      providers: [MycologyService, PrismaService, CollectionAccessResolver],
    }).compile();

    service = module.get(MycologyService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.fungus.deleteMany();
    await prisma.collection.deleteMany();
  });

  const fungusFixture = (
    species = 'Candida albicans',
    extra: Partial<Prisma.FungusUncheckedCreateInput> = {},
  ): Prisma.FungusUncheckedCreateInput => ({
    species,
    // Org-stamped contribution so the org-scope read branch returns it.
    source: `org:${ORG}`,
    organizationId: ORG,
    type: FungusType.LEVURES,
    category: FungusCategory.PATHOGENES,
    aerobic: true,
    dimorphic: true,
    ...extra,
  });

  // The platform reference catalog: a `system:true` collection read-widened to every org.
  const makeSystemCollection = () =>
    prisma.collection.create({
      data: {
        name: 'Mycology reference catalog',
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
  const makeReferenceRow = (species = 'Reference yeast') =>
    prisma.fungus.create({
      data: fungusFixture(species, { source: 'curated', organizationId: ORG }),
    });

  // A platform reference row visible to an ORG-LESS caller: no org, filed into the
  // read-widened system catalog. The org-less read surfaces it via the collection branch.
  const makeSystemReferenceRow = async (species = 'Reference yeast') => {
    const system = await makeSystemCollection();
    return prisma.fungus.create({
      data: fungusFixture(species, {
        source: 'curated',
        organizationId: null,
        collectionId: system.id,
      }),
    });
  };

  it('findAll returns all fungi', async () => {
    await prisma.fungus.create({ data: fungusFixture('Candida albicans') });
    await prisma.fungus.create({
      data: fungusFixture('Aspergillus fumigatus', {
        type: FungusType.MOISISSURES,
      }),
    });
    const all = await service.findAll([ORG], USER);
    expect(all).toHaveLength(2);
  });

  it('findAll returns empty list if no fungi', async () => {
    const all = await service.findAll([ORG], USER);
    expect(all).toHaveLength(0);
  });

  it('findById returns the fungus', async () => {
    const created = await prisma.fungus.create({ data: fungusFixture() });
    const found = await service.findById(created.id, [ORG], USER);
    expect(found.species).toBe('Candida albicans');
  });

  it('findById throws NotFoundException if not found', async () => {
    await expect(service.findById(99999n, [ORG], USER)).rejects.toThrow(NotFoundException);
  });

  it('search finds by species (case-insensitive)', async () => {
    await prisma.fungus.create({ data: fungusFixture('Candida albicans') });
    await prisma.fungus.create({
      data: fungusFixture('Aspergillus fumigatus', {
        type: FungusType.MOISISSURES,
      }),
    });
    const results = await service.search('candid', [ORG], USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.species).toBe('Candida albicans');
  });

  it('identifyByProfile scores by matching attributes', async () => {
    await prisma.fungus.create({
      data: fungusFixture('Candida A', {
        type: FungusType.LEVURES,
        aerobic: true,
        dimorphic: true,
      }),
    });
    await prisma.fungus.create({
      data: fungusFixture('Aspergillus B', {
        type: FungusType.MOISISSURES,
        aerobic: true,
        dimorphic: false,
      }),
    });

    const results = await service.identifyByProfile(
      {
        type: FungusTypeDto.LEVURES,
        aerobic: true,
      },
      [ORG],
      USER,
    );
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0]!.fungus.species).toBe('Candida A');
    expect(results[0]!.score).toBeGreaterThanOrEqual(2);
  });

  it('identifyByProfile returns empty list if no attributes provided', async () => {
    await prisma.fungus.create({ data: fungusFixture() });
    const results = await service.identifyByProfile({}, [ORG], USER);
    expect(results).toHaveLength(0);
  });

  it('identifyByApiCode finds by API code', async () => {
    await prisma.fungus.create({
      data: {
        ...fungusFixture(),
        apiCodes: [{ gallery: 'ID 32C', code: 'FUNGI01' }],
      },
    });
    const results = await service.identifyByApiCode('FUNGI01', [ORG], USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.species).toBe('Candida albicans');
  });

  it('identifyByApiCode returns empty list if code is unknown', async () => {
    await prisma.fungus.create({ data: fungusFixture() });
    const results = await service.identifyByApiCode('XXXXXX', [ORG], USER);
    expect(results).toHaveLength(0);
  });

  // --- AgDR-LOCAL-0046 §3: server-authoritative source stamping --------------------

  it('create stamps source=org:<orgId> and ignores any client-supplied source', async () => {
    const created = await service.create(
      // No `source` field on the DTO, but prove a hostile client value is never read.
      {
        species: 'Org fungus',
        source: 'curated',
      } as unknown as Parameters<MycologyService['create']>[0],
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
    await makeSystemReferenceRow('Reference yeast');
    // A contribution owned by ORG — must NOT be visible to an org-less caller.
    await prisma.fungus.create({ data: fungusFixture('Org A private fungus') });

    const visible = await service.findAll([], USER);
    expect(visible.map((f) => f.species)).toEqual(['Reference yeast']);
  });

  // --- AgDR-LOCAL-0046 Stage 1: cross-org isolation --------------------------------

  it('org A findAll excludes org B rows', async () => {
    await prisma.fungus.create({ data: fungusFixture('Org A fungus') });
    await prisma.fungus.create({
      data: fungusFixture('Org B fungus', {
        source: `org:${ORG_B}`,
        organizationId: ORG_B,
      }),
    });

    const aVisible = await service.findAll([ORG], USER);
    expect(aVisible.map((f) => f.species)).toEqual(['Org A fungus']);
  });
});
