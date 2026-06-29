import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { type Prisma, ViralRank } from '@prisma/client';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { VirologyService } from './virology.service';

describe('VirologyService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: VirologyService;
  let prisma: PrismaService;

  // AgDR-LOCAL-0046 Stage 1 — reads are org+user scoped, with a `system:true` reference
  // catalog read-widened to every org. ORG_A is the caller org for most fixtures; ORG_B
  // is a second, independent lab used to prove cross-org isolation. USER is the caller.
  const ORG_A = 100n;
  const ORG_B = 200n;
  const USER = 1n;
  const moduleKey = 'virology';

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      // Real resolver against the test DB — exercises the AgDR-LOCAL-0046 scoping
      // wiring end to end, not a stub.
      providers: [VirologyService, PrismaService, CollectionAccessResolver],
    }).compile();

    service = module.get(VirologyService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.viralStrain.deleteMany();
    await prisma.viralTaxon.deleteMany();
    await prisma.collection.deleteMany();
  });

  // A shared taxon every strain references (taxa are reference data, not collection-scoped).
  const makeTaxon = (scientificName = 'Severe acute respiratory syndrome-related coronavirus') =>
    prisma.viralTaxon.create({
      data: { scientificName, rank: ViralRank.SPECIES },
    });

  // The platform reference catalog: a `system:true` collection read-widened to every org.
  const makeSystemCollection = () =>
    prisma.collection.create({
      data: {
        name: 'Virology reference catalog',
        moduleId: moduleKey,
        system: true,
        // A system catalog still needs an owning org column (schema NOT NULL); it is
        // platform-owned. The `system` flag, not the org, drives the read-widening.
        organizationId: 0n,
      },
    });

  const strainFixture = (
    taxonId: bigint,
    name = 'SARS-CoV-2 Wuhan-Hu-1',
    extra: Partial<Prisma.ViralStrainUncheckedCreateInput> = {},
  ): Prisma.ViralStrainUncheckedCreateInput => ({
    name,
    externalId: name,
    taxonId,
    // Org-stamped contribution so the org-scope read branch returns it. Overridden by
    // `extra` for reference fixtures.
    source: `org:${ORG_A}`,
    organizationId: ORG_A,
    ...extra,
  });

  // A curated reference row REACHABLE by the caller-org write path: source not `org:*`
  // (the ViralStrain default 'virodb'), but stamped with the caller org so
  // `findEditable`'s own-org fast-path returns it and the in-place-edit immutability
  // guard (403) — not a 404 — fires. (A row filed only into the non-editable system
  // catalog would 404 the write path before the guard.)
  const makeReferenceRow = (taxonId: bigint, name = 'Reference strain') =>
    prisma.viralStrain.create({
      data: strainFixture(taxonId, name, { source: 'virodb', organizationId: ORG_A }),
    });

  // A platform reference row visible to an ORG-LESS caller: no org, filed into the
  // read-widened system catalog. The org-less read surfaces it via the collection branch.
  const makeSystemReferenceRow = async (taxonId: bigint, name = 'Reference strain') => {
    const system = await makeSystemCollection();
    return prisma.viralStrain.create({
      data: strainFixture(taxonId, name, {
        source: 'virodb',
        organizationId: null,
        collectionId: system.id,
      }),
    });
  };

  it('findAll returns all the caller-org strains', async () => {
    const taxon = await makeTaxon();
    await prisma.viralStrain.create({ data: strainFixture(taxon.id, 'Strain A') });
    await prisma.viralStrain.create({ data: strainFixture(taxon.id, 'Strain B') });
    const all = await service.findAll([ORG_A], USER);
    expect(all).toHaveLength(2);
  });

  it('findAll returns an empty list when the caller org has no strains', async () => {
    const all = await service.findAll([ORG_A], USER);
    expect(all).toHaveLength(0);
  });

  it('findById returns the strain joined with its taxon', async () => {
    const taxon = await makeTaxon();
    const created = await prisma.viralStrain.create({ data: strainFixture(taxon.id) });
    const found = await service.findById(created.id, [ORG_A], USER);
    expect(found.name).toBe('SARS-CoV-2 Wuhan-Hu-1');
    expect(found.taxon.scientificName).toBe(
      'Severe acute respiratory syndrome-related coronavirus',
    );
  });

  it('findById throws NotFoundException when not found', async () => {
    await expect(service.findById(99999n, [ORG_A], USER)).rejects.toThrow(NotFoundException);
  });

  it('search finds by strain name (case-insensitive)', async () => {
    const taxon = await makeTaxon();
    await prisma.viralStrain.create({ data: strainFixture(taxon.id, 'Wuhan-Hu-1') });
    await prisma.viralStrain.create({ data: strainFixture(taxon.id, 'Omicron BA.1') });
    const results = await service.search('wuhan', [ORG_A], USER);
    expect(results).toHaveLength(1);
    expect(results[0]!.name).toBe('Wuhan-Hu-1');
  });

  // --- AgDR-LOCAL-0046 §3: server-authoritative source stamping --------------------

  it('create stamps source=org:<orgId> and ignores any client-supplied source', async () => {
    const taxon = await makeTaxon();
    const created = await service.create(
      // The create DTO has no `source` field, but a hostile client could try to inject
      // one — cast through unknown to prove the service never reads it.
      {
        externalId: 'X1',
        name: 'New strain',
        taxonId: Number(taxon.id),
        source: 'curated',
      } as unknown as Parameters<VirologyService['create']>[0],
      ORG_A,
      USER,
    );
    expect(created.source).toBe(`org:${ORG_A}`);
    expect(created.organizationId).toBe(ORG_A);
  });

  // --- AgDR-LOCAL-0046 §3: reference rows are immutable to tenants -----------------

  it('update throws Forbidden on a reference row (source not org:*)', async () => {
    const taxon = await makeTaxon();
    const reference = await makeReferenceRow(taxon.id);
    await expect(service.update(reference.id, { name: 'hijacked' }, ORG_A, USER)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('delete throws Forbidden on a reference row (source not org:*)', async () => {
    const taxon = await makeTaxon();
    const reference = await makeReferenceRow(taxon.id);
    await expect(service.delete(reference.id, ORG_A, USER)).rejects.toThrow(ForbiddenException);
  });

  // --- AgDR-LOCAL-0046 Stage 1: org-less read sees the system catalog only ---------

  it('an org-less read (orgIds=[]) returns reference rows and NOT another org contribution', async () => {
    const taxon = await makeTaxon();
    await makeSystemReferenceRow(taxon.id, 'Reference strain');
    // A contribution owned by ORG_A — must NOT be visible to an org-less caller.
    await prisma.viralStrain.create({
      data: strainFixture(taxon.id, 'Org A private strain'),
    });

    const visible = await service.findAll([], USER);
    expect(visible.map((s) => s.name)).toEqual(['Reference strain']);
  });

  it('findById for an org-less caller surfaces a reference row but 404s an org contribution', async () => {
    const taxon = await makeTaxon();
    const reference = await makeSystemReferenceRow(taxon.id, 'Reference strain');
    const orgRow = await prisma.viralStrain.create({
      data: strainFixture(taxon.id, 'Org A private strain'),
    });

    const seen = await service.findById(reference.id, [], USER);
    expect(seen.name).toBe('Reference strain');
    await expect(service.findById(orgRow.id, [], USER)).rejects.toThrow(NotFoundException);
  });

  // --- AgDR-LOCAL-0046 Stage 1: cross-org isolation --------------------------------

  it('org A findAll excludes org B rows', async () => {
    const taxon = await makeTaxon();
    await prisma.viralStrain.create({ data: strainFixture(taxon.id, 'Org A strain') });
    await prisma.viralStrain.create({
      data: strainFixture(taxon.id, 'Org B strain', {
        source: `org:${ORG_B}`,
        organizationId: ORG_B,
      }),
    });

    const aVisible = await service.findAll([ORG_A], USER);
    expect(aVisible.map((s) => s.name)).toEqual(['Org A strain']);
  });

  // --- AgDR-LOCAL-0046 §4: findAll scoped to the active collection -----------------
  // Two-state model — the user views EITHER the reference catalog OR their fork, never
  // their union; selection picks the namespace (collectionId), absence keeps the union.

  it('findAll scopes to the active collection (system → reference, fork → org rows, none → union)', async () => {
    const taxon = await makeTaxon();
    const system = await makeSystemCollection();
    await prisma.viralStrain.create({
      data: strainFixture(taxon.id, 'Reference strain', {
        source: 'virodb',
        organizationId: null,
        collectionId: system.id,
      }),
    });
    const fork = await prisma.collection.create({
      data: {
        name: 'Org A fork',
        moduleId: moduleKey,
        organizationId: ORG_A,
        createdById: USER,
        forkedFromId: system.id,
      },
    });
    await prisma.viralStrain.create({
      data: strainFixture(taxon.id, 'Org A contribution', { collectionId: fork.id }),
    });

    const union = await service.findAll([ORG_A], USER);
    expect(union.map((s) => s.name).sort((a, b) => a.localeCompare(b))).toEqual([
      'Org A contribution',
      'Reference strain',
    ]);

    const refOnly = await service.findAll([ORG_A], USER, system.id);
    expect(refOnly.map((s) => s.name)).toEqual(['Reference strain']);

    const forkOnly = await service.findAll([ORG_A], USER, fork.id);
    expect(forkOnly.map((s) => s.name)).toEqual(['Org A contribution']);
  });

  it('findAll ignores a non-viewable collectionId (falls back to the viewable union, no cross-org leak)', async () => {
    const taxon = await makeTaxon();
    await prisma.viralStrain.create({ data: strainFixture(taxon.id, 'Org A strain') });
    const foreign = await prisma.collection.create({
      data: { name: 'Org B private', moduleId: moduleKey, organizationId: ORG_B, createdById: 2n },
    });
    await prisma.viralStrain.create({
      data: strainFixture(taxon.id, 'Org B strain', {
        source: `org:${ORG_B}`,
        organizationId: ORG_B,
        collectionId: foreign.id,
      }),
    });

    // Scoping to a collection the caller cannot view must NOT return its rows; it
    // falls back to the caller's viewable union (which excludes ORG_B's row).
    const scoped = await service.findAll([ORG_A], USER, foreign.id);
    expect(scoped.map((s) => s.name)).toEqual(['Org A strain']);
  });
});
