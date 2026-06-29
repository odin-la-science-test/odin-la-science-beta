import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { CollectionService } from './collection.service';

describe('CollectionService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: CollectionService;
  let prisma: PrismaService;

  // Users — plain ids; collection FKs are app-layer (AgDR-LOCAL-0023, mirrors 0038).
  const CREATOR = 1n;
  const PEER = 2n; // same lab as CREATOR (passes the same @CurrentOrg)
  const STRANGER = 3n; // a different, independent lab
  const MEMBER = 4n; // cross-org user granted an explicit CollectionMembership

  // Orgs — `organizationId` OWNS the collection; the caller's value is the
  // JWT-resolved ACTIVE org (@CurrentOrg), so tests pass it directly.
  const ORG_A = 10n;
  const ORG_B = 20n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [CollectionService, PrismaService],
    }).compile();

    service = module.get(CollectionService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();

    // addMember now positively validates the target user exists (OWASP ASVS V4),
    // so the user ids the tests reference must be real rows. collection FKs stay
    // app-layer; these User rows back the existence + org-scope checks.
    for (const id of [CREATOR, PEER, STRANGER, MEMBER]) {
      await prisma.user.create({
        data: { id, email: `user${id}@test.local`, firstName: 'T', lastName: `${id}` },
      });
    }
  }, 60_000);

  afterAll(async () => {
    await prisma?.user.deleteMany();
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.organizationMembership.deleteMany();
    await prisma.organization.deleteMany();
    await prisma.collectionMembership.deleteMany();
    // Catalog rows reference a collection (SetNull FK) — clear them before the
    // collections so the system-catalog fork tests start from a clean slate.
    await prisma.viralStrain.deleteMany();
    await prisma.viralTaxon.deleteMany();
    await prisma.bacterium.deleteMany();
    await prisma.fungus.deleteMany();
    await prisma.collection.deleteMany();
  });

  const fixture = (name = 'Ma collection', extra: Record<string, unknown> = {}) => ({
    name,
    moduleId: 'contacts',
    visibility: 'PRIVATE',
    editPolicy: 'OWNER_ONLY',
    forkable: false,
    ...extra,
  });

  // --- create / ownership stamping (org-owned container, AgDR-LOCAL-0023) ---

  it('create stamps organizationId (owning) and createdById (attribution)', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    expect(col.organizationId).toBe(ORG_A);
    expect(col.createdById).toBe(CREATOR);
    expect(col.name).toBe('Ma collection');
    expect(col.moduleId).toBe('contacts');
  });

  it('findByIdUnscoped retrieves a collection regardless of caller scope', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    const found = await service.findByIdUnscoped(col.id);
    expect(found.id).toBe(col.id);
  });

  it('findByIdUnscoped throws NotFoundException if not found', async () => {
    await expect(service.findByIdUnscoped(99999n)).rejects.toThrow(NotFoundException);
  });

  // --- findAccessible: own-org ∪ memberships ------------------------------

  it('findAccessible returns every collection of the caller active org (any creator)', async () => {
    await service.create(fixture('Mine'), ORG_A, CREATOR);
    await service.create(fixture('Peer made it'), ORG_A, PEER);
    const results = await service.findAccessible(CREATOR, ORG_A);
    expect(results.map((c) => c.name).sort((a, b) => a.localeCompare(b))).toEqual([
      'Mine',
      'Peer made it',
    ]);
  });

  it('findAccessible excludes other orgs collections (no membership)', async () => {
    await service.create(fixture('Foreign'), ORG_B, STRANGER);
    const results = await service.findAccessible(CREATOR, ORG_A);
    expect(results).toHaveLength(0);
  });

  it('findAccessible includes cross-org collections the caller is a member of', async () => {
    const shared = await service.create(fixture('Shared with me'), ORG_B, STRANGER);
    await service.addMember(shared.id, CREATOR, 'VIEWER', STRANGER);
    const results = await service.findAccessible(CREATOR, ORG_A);
    expect(results).toHaveLength(1);
    expect(results[0]!.id).toBe(shared.id);
  });

  it('findAccessible filters by moduleId', async () => {
    await service.create(fixture('Contacts col'), ORG_A, CREATOR);
    await service.create(fixture('Notes col', { moduleId: 'notes' }), ORG_A, CREATOR);
    const results = await service.findAccessible(CREATOR, ORG_A, 'contacts');
    expect(results).toHaveLength(1);
    expect(results[0]!.moduleId).toBe('contacts');
  });

  it('findAccessible excludes soft-deleted collections', async () => {
    const col = await service.create(fixture('Doomed'), ORG_A, CREATOR);
    await service.delete(col.id, CREATOR);
    const results = await service.findAccessible(CREATOR, ORG_A);
    expect(results).toHaveLength(0);
  });

  it('findPagedAccessible pages within the accessible scope', async () => {
    await service.create(fixture('Col A'), ORG_A, CREATOR);
    await service.create(fixture('Col B'), ORG_A, PEER);
    await service.create(fixture('Col C'), ORG_A, CREATOR);
    await service.create(fixture('Foreign'), ORG_B, STRANGER); // must not count
    const page0 = await service.findPagedAccessible(CREATOR, ORG_A, 0, 2);
    expect(page0.content).toHaveLength(2);
    expect(page0.totalElements).toBe(3);
    const page1 = await service.findPagedAccessible(CREATOR, ORG_A, 1, 2);
    expect(page1.content).toHaveLength(1);
  });

  // --- getOrCreateDefault: per-org default (AgDR-LOCAL-0023) ---------------
  // getOrCreateDefault validates moduleId against the server-authoritative
  // module catalogue (#221) — 'contact' is the catalogue key (singular), unlike
  // the free-form moduleId strings used by create().

  it('getOrCreateDefault creates the default collection stamped with org + creator', async () => {
    const col = await service.getOrCreateDefault('contact', ORG_A, CREATOR);
    expect(col.defaultCollection).toBe(true);
    expect(col.moduleId).toBe('contact');
    expect(col.organizationId).toBe(ORG_A);
    expect(col.createdById).toBe(CREATOR);
  });

  it('getOrCreateDefault reuses the existing default of the org — even for another member', async () => {
    const first = await service.getOrCreateDefault('contact', ORG_A, CREATOR);
    const second = await service.getOrCreateDefault('contact', ORG_A, PEER);
    expect(second.id).toBe(first.id);
  });

  it('getOrCreateDefault is per-org: another org gets its own default', async () => {
    const a = await service.getOrCreateDefault('contact', ORG_A, CREATOR);
    const b = await service.getOrCreateDefault('contact', ORG_B, STRANGER);
    expect(b.id).not.toBe(a.id);
    expect(b.organizationId).toBe(ORG_B);
  });

  it('getOrCreateDefault rejects a moduleId outside the catalogue (#221)', async () => {
    await expect(service.getOrCreateDefault('not-a-module', ORG_A, CREATOR)).rejects.toThrow(
      BadRequestException,
    );
  });

  // --- canView (org-owned tiers) -------------------------------------------

  it('canView: creator can view their PRIVATE collection', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    expect(await service.canView(col.id, CREATOR, ORG_A)).toBe(true);
  });

  it('canView: PRIVATE is not visible to an org peer without membership', async () => {
    const col = await service.create(fixture('Privée'), ORG_A, CREATOR);
    expect(await service.canView(col.id, PEER, ORG_A)).toBe(false);
  });

  it('canView: TEAM is visible to the whole owning lab', async () => {
    const col = await service.create(fixture('Lab-wide', { visibility: 'TEAM' }), ORG_A, CREATOR);
    expect(await service.canView(col.id, PEER, ORG_A)).toBe(true);
  });

  it('canView: TEAM is NOT visible to another lab', async () => {
    const col = await service.create(fixture('Lab-only', { visibility: 'TEAM' }), ORG_A, CREATOR);
    expect(await service.canView(col.id, STRANGER, ORG_B)).toBe(false);
  });

  it('canView: PUBLIC does NOT grant cross-tenant read (quickshare is the publish path)', async () => {
    // The cross-tenant fix: an independent lab on the same instance must never
    // auto-see another lab's collection, even one flagged PUBLIC.
    const col = await service.create(fixture('Publique', { visibility: 'PUBLIC' }), ORG_A, CREATOR);
    expect(await service.canView(col.id, STRANGER, ORG_B)).toBe(false);
  });

  it('canView: an explicit membership grants view across orgs', async () => {
    const col = await service.create(fixture('Invited'), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    expect(await service.canView(col.id, MEMBER, ORG_B)).toBe(true);
  });

  // --- canEdit (editPolicy tiers) ------------------------------------------

  it('canEdit: creator can always edit', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    expect(await service.canEdit(col.id, CREATOR, ORG_A)).toBe(true);
  });

  it('canEdit: OWNER_ONLY blocks even an EDITOR member', async () => {
    const col = await service.create(fixture('Locked'), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    expect(await service.canEdit(col.id, MEMBER, ORG_B)).toBe(false);
  });

  it('canEdit: COLLABORATORS requires the EDITOR role', async () => {
    const col = await service.create(
      fixture('Shared', { editPolicy: 'COLLABORATORS' }),
      ORG_A,
      CREATOR,
    );
    await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    expect(await service.canEdit(col.id, MEMBER, ORG_B)).toBe(true);
  });

  it('canEdit: COLLABORATORS denies a VIEWER member and a non-member', async () => {
    const col = await service.create(
      fixture('Shared', { editPolicy: 'COLLABORATORS' }),
      ORG_A,
      CREATOR,
    );
    await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    expect(await service.canEdit(col.id, MEMBER, ORG_B)).toBe(false);
    expect(await service.canEdit(col.id, STRANGER, ORG_B)).toBe(false);
  });

  it('canEdit: TEAM policy grants the owning lab and only the owning lab', async () => {
    const col = await service.create(fixture('Lab pad', { editPolicy: 'TEAM' }), ORG_A, CREATOR);
    expect(await service.canEdit(col.id, PEER, ORG_A)).toBe(true);
    expect(await service.canEdit(col.id, STRANGER, ORG_B)).toBe(false);
  });

  // --- update: content vs settings split (AgDR-0213 §4) --------------------

  it('update: creator can change both content and settings', async () => {
    const col = await service.create(fixture('Owned'), ORG_A, CREATOR);
    const updated = await service.update(
      col.id,
      { name: 'New name', visibility: 'TEAM', editPolicy: 'COLLABORATORS', forkable: true },
      CREATOR,
      ORG_A,
    );
    expect(updated.name).toBe('New name');
    expect(updated.visibility).toBe('TEAM');
    expect(updated.editPolicy).toBe('COLLABORATORS');
    expect(updated.forkable).toBe(true);
  });

  it('update: EDITOR collaborator (COLLABORATORS policy) can edit content (name)', async () => {
    const col = await service.create(
      fixture('Shared', { editPolicy: 'COLLABORATORS' }),
      ORG_A,
      CREATOR,
    );
    await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    const updated = await service.update(col.id, { name: 'Edited' }, MEMBER, ORG_B);
    expect(updated.name).toBe('Edited');
  });

  it('update: TEAM edit-policy lets a lab peer edit content', async () => {
    const col = await service.create(
      fixture('Lab-editable', { editPolicy: 'TEAM' }),
      ORG_A,
      CREATOR,
    );
    const updated = await service.update(col.id, { name: 'Org edit' }, PEER, ORG_A);
    expect(updated.name).toBe('Org edit');
  });

  it.each([
    ['visibility', { visibility: 'PUBLIC' }],
    ['editPolicy', { editPolicy: 'TEAM' }],
    ['forkable', { forkable: true }],
  ] as const)(
    'update: a non-creator with edit rights CANNOT change %s (creator-only setting)',
    async (_setting, patch) => {
      const col = await service.create(
        fixture('Shared', { editPolicy: 'COLLABORATORS' }),
        ORG_A,
        CREATOR,
      );
      await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
      await expect(service.update(col.id, { ...patch }, MEMBER, ORG_B)).rejects.toThrow(
        ForbiddenException,
      );
    },
  );

  it('update: OWNER_ONLY policy blocks an EDITOR member from content edits', async () => {
    const col = await service.create(fixture('Locked'), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    await expect(service.update(col.id, { name: 'Nope' }, MEMBER, ORG_B)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('update: a stranger with no org link nor membership cannot edit content', async () => {
    const col = await service.create(
      fixture('Open-ish', { editPolicy: 'COLLABORATORS' }),
      ORG_A,
      CREATOR,
    );
    await expect(service.update(col.id, { name: 'Hacked' }, STRANGER, ORG_B)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('update: a system reference catalog is platform-managed — even its creator cannot retune settings or name', async () => {
    // A system catalog's createdById is the platform bootstrap user; in a
    // single-tenant deployment that collapses onto a real account, so `isCreator`
    // is true — the `system` guard (AgDR-LOCAL-0046) must still block the edit, or
    // a tenant could retune who reads/edits/forks the OLS reference catalog.
    const col = await prisma.collection.create({
      data: {
        name: 'Reference catalog - virology',
        moduleId: 'virology',
        organizationId: ORG_A,
        createdById: CREATOR,
        system: true,
        forkable: true,
      },
    });
    await expect(
      service.update(col.id, { visibility: 'PRIVATE', forkable: false }, CREATOR, ORG_A),
    ).rejects.toThrow(ForbiddenException);
    await expect(service.update(col.id, { name: 'Renamed' }, CREATOR, ORG_A)).rejects.toThrow(
      ForbiddenException,
    );
  });

  // --- delete: strictly creator-only ---------------------------------------

  it('delete soft-deletes (creator) — excluded from findAccessible', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    await service.delete(col.id, CREATOR);
    const all = await service.findAccessible(CREATOR, ORG_A);
    expect(all).toHaveLength(0);
  });

  it('delete throws ForbiddenException for a non-creator — even a TEAM-policy lab peer', async () => {
    const col = await service.create(fixture('Lab pad', { editPolicy: 'TEAM' }), ORG_A, CREATOR);
    await expect(service.delete(col.id, PEER)).rejects.toThrow(ForbiddenException);
  });

  it('delete throws ForbiddenException for an EDITOR collaborator', async () => {
    const col = await service.create(
      fixture('Shared', { editPolicy: 'COLLABORATORS' }),
      ORG_A,
      CREATOR,
    );
    await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    await expect(service.delete(col.id, MEMBER)).rejects.toThrow(ForbiddenException);
  });

  it('delete throws BadRequestException for a system collection', async () => {
    const col = await prisma.collection.create({
      data: {
        name: 'Système',
        moduleId: 'contacts',
        organizationId: ORG_A,
        createdById: CREATOR,
        system: true,
      },
    });
    await expect(service.delete(col.id, CREATOR)).rejects.toThrow(BadRequestException);
  });

  // --- fork: read + copy into the forker's own org --------------------------

  it('fork stamps the forker org and identity (viewable source)', async () => {
    const col = await service.create(
      fixture('Original', { forkable: true, visibility: 'TEAM' }),
      ORG_A,
      CREATOR,
    );
    const forked = await service.fork(col.id, ORG_A, PEER);
    expect(forked.name).toContain('Copie de Original');
    expect(forked.forkedFromId).toBe(col.id);
    expect(forked.organizationId).toBe(ORG_A);
    expect(forked.createdById).toBe(PEER);
    expect(forked.visibility).toBe('PRIVATE');
  });

  it('fork by a cross-org collection member lands in the member own org', async () => {
    const col = await service.create(fixture('Original', { forkable: true }), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    const forked = await service.fork(col.id, ORG_B, MEMBER);
    expect(forked.organizationId).toBe(ORG_B);
    expect(forked.createdById).toBe(MEMBER);
  });

  it('fork of a PUBLIC collection by another lab throws NotFound (PUBLIC ≠ cross-tenant read)', async () => {
    const col = await service.create(
      fixture('Flagged public', { forkable: true, visibility: 'PUBLIC' }),
      ORG_A,
      CREATOR,
    );
    await expect(service.fork(col.id, ORG_B, STRANGER)).rejects.toThrow(NotFoundException);
  });

  it('fork of a PRIVATE collection by a non-member throws NotFound (visibility governs read)', async () => {
    const col = await service.create(fixture('Secret', { forkable: true }), ORG_A, CREATOR);
    await expect(service.fork(col.id, ORG_A, PEER)).rejects.toThrow(NotFoundException);
  });

  it('fork throws BadRequestException if not forkable', async () => {
    // TEAM so the lab peer passes the canView gate (which runs first and
    // returns NotFound, by design, to avoid leaking existence) and reaches
    // the forkable check.
    const col = await service.create(
      fixture('Non-forkable', { forkable: false, visibility: 'TEAM' }),
      ORG_A,
      CREATOR,
    );
    await expect(service.fork(col.id, ORG_A, PEER)).rejects.toThrow(BadRequestException);
  });

  // --- fork of a system reference catalog: row-copy + per-org idempotency ---
  // (AgDR-LOCAL-0046 Stage 1). A `system:true` catalog copies its rows into the fork
  // re-stamped `source='org:<orgId>'`; the model is ONE editable copy per org per
  // catalog, so a repeat fork by the same org must return the existing fork (the
  // re-stamp keeps `externalId` verbatim, which would otherwise trip
  // ViralStrain @@unique([source, externalId]) → P2002 on the second fork).

  const seedVirologyCatalog = async (): Promise<{
    catalog: Awaited<ReturnType<typeof service.getOrCreateSystemCatalog>>;
    externalIds: string[];
  }> => {
    const catalog = await service.getOrCreateSystemCatalog('virology', ORG_A, CREATOR);
    const taxon = await prisma.viralTaxon.create({
      data: { scientificName: 'Severe acute respiratory syndrome-related coronavirus' },
    });
    const externalIds = ['VMR-0001', 'VMR-0002'];
    for (const externalId of externalIds) {
      await prisma.viralStrain.create({
        data: {
          source: 'virodb',
          externalId,
          name: `Strain ${externalId}`,
          taxonId: taxon.id,
          organizationId: ORG_A,
          collectionId: catalog.id,
        },
      });
    }
    return { catalog, externalIds };
  };

  it('first fork of a system catalog copies + re-stamps rows (org source, fresh ids, fork collectionId)', async () => {
    const { catalog, externalIds } = await seedVirologyCatalog();

    const fork = await service.fork(catalog.id, ORG_B, STRANGER);
    expect(fork.forkedFromId).toBe(catalog.id);
    expect(fork.organizationId).toBe(ORG_B);

    const copied = await prisma.viralStrain.findMany({
      where: { collectionId: fork.id },
      orderBy: { externalId: 'asc' },
    });
    expect(copied).toHaveLength(2);
    for (const row of copied) {
      expect(row.source).toBe(`org:${ORG_B}`); // re-stamped to the forking org
      expect(row.collectionId).toBe(fork.id); // filed into the fork
      expect(row.organizationId).toBe(ORG_B);
    }
    // externalId carried verbatim; the source change is what avoids the unique clash.
    const byString = (a: string, b: string): number => a.localeCompare(b);
    expect(copied.map((r) => r.externalId).sort(byString)).toEqual([...externalIds].sort(byString));

    // The source catalog's own rows are untouched (fresh ids on the copies).
    const sourceRows = await prisma.viralStrain.findMany({ where: { collectionId: catalog.id } });
    expect(sourceRows).toHaveLength(2);
    const copiedIds = new Set(copied.map((r) => r.id.toString()));
    for (const r of sourceRows) expect(copiedIds.has(r.id.toString())).toBe(false);
  });

  it('a SECOND fork by the same org returns the SAME collection (no P2002, no duplicate rows)', async () => {
    const { catalog } = await seedVirologyCatalog();

    const first = await service.fork(catalog.id, ORG_B, STRANGER);
    // The re-stamped (source='org:20', externalId) pairs already exist; without the
    // idempotency guard this second call trips ViralStrain @@unique → P2002.
    const second = await service.fork(catalog.id, ORG_B, STRANGER);

    expect(second.id).toBe(first.id); // same editable copy returned

    // No duplicate copy collection, and no duplicated catalog rows.
    const forks = await prisma.collection.findMany({
      where: { forkedFromId: catalog.id, organizationId: ORG_B, deletedAt: null },
    });
    expect(forks).toHaveLength(1);
    const copied = await prisma.viralStrain.findMany({ where: { collectionId: first.id } });
    expect(copied).toHaveLength(2);
  });

  it('a DIFFERENT org still gets its own independent fork (per-org idempotency, not global)', async () => {
    const { catalog } = await seedVirologyCatalog();
    const forkB = await service.fork(catalog.id, ORG_B, STRANGER);
    const forkA = await service.fork(catalog.id, ORG_A, PEER);
    expect(forkA.id).not.toBe(forkB.id);
    expect(forkA.organizationId).toBe(ORG_A);
    const copiedA = await prisma.viralStrain.findMany({ where: { collectionId: forkA.id } });
    expect(copiedA).toHaveLength(2);
    for (const row of copiedA) expect(row.source).toBe(`org:${ORG_A}`);
  });

  it('bacteriology system catalog fork re-stamps the generic catalog rows too', async () => {
    const catalog = await service.getOrCreateSystemCatalog('bacteriology', ORG_A, CREATOR);
    await prisma.bacterium.create({
      data: {
        species: 'Escherichia coli',
        source: 'curated',
        organizationId: ORG_A,
        collectionId: catalog.id,
      },
    });
    const fork = await service.fork(catalog.id, ORG_B, STRANGER);
    const copied = await prisma.bacterium.findMany({ where: { collectionId: fork.id } });
    expect(copied).toHaveLength(1);
    expect(copied[0]!.source).toBe(`org:${ORG_B}`);
    expect(copied[0]!.species).toBe('Escherichia coli'); // payload carried verbatim
    // Second fork is idempotent for bacteriology too (no per-table unique here, but
    // the single-copy model still holds for every system catalog).
    const again = await service.fork(catalog.id, ORG_B, STRANGER);
    expect(again.id).toBe(fork.id);
    expect(await prisma.bacterium.count({ where: { collectionId: fork.id } })).toBe(1);
  });

  // --- catalog default / read-edit model (AgDR-LOCAL-0046 two-state correction) ---
  // A catalog module has exactly two addressable states: the read-only system
  // reference catalog (the read default) and the org's fork (editable). There is
  // NO per-org empty 'Default - <module>' for catalog modules.

  it('getOrCreateDefault returns the system reference catalog for a catalog module (no per-org Default minted)', async () => {
    const catalog = await service.getOrCreateSystemCatalog('virology', ORG_A, CREATOR);
    // A tenant (ORG_B) asking for the catalog default gets the platform system
    // catalog — NOT a per-org empty 'Default - virology'.
    const def = await service.getOrCreateDefault('virology', ORG_B, STRANGER);
    expect(def.id).toBe(catalog.id);
    expect(def.system).toBe(true);
    const orgDefault = await prisma.collection.findFirst({
      where: { moduleId: 'virology', organizationId: ORG_B, system: false },
    });
    expect(orgDefault).toBeNull();
  });

  it('getOrCreateDefault still mints a per-org default for a NON-catalog module', async () => {
    const def = await service.getOrCreateDefault('inventory', ORG_B, STRANGER);
    expect(def.system).toBe(false);
    expect(def.defaultCollection).toBe(true);
    expect(def.organizationId).toBe(ORG_B);
    expect(def.moduleId).toBe('inventory');
  });

  it('findAccessible surfaces the system reference catalog as selectable to any tenant', async () => {
    const catalog = await service.getOrCreateSystemCatalog('virology', ORG_A, CREATOR);
    // STRANGER in ORG_B neither owns nor is a member of the catalog, yet it must
    // appear in their collection list (read-only, selectable) per the two-state model.
    const accessible = await service.findAccessible(STRANGER, ORG_B, 'virology');
    expect(accessible.map((c) => c.id)).toContain(catalog.id);
    expect(accessible.find((c) => c.id === catalog.id)!.system).toBe(true);
  });

  it('a system reference catalog is viewable (read-allow) but NOT editable (write-deny) by a tenant', async () => {
    const catalog = await service.getOrCreateSystemCatalog('virology', ORG_A, CREATOR);
    expect(await service.canView(catalog.id, STRANGER, ORG_B)).toBe(true);
    expect(await service.canEdit(catalog.id, STRANGER, ORG_B)).toBe(false);
  });

  // --- members --------------------------------------------------------------

  // Create an Organization row + an ACTIVE membership for `userId`, so the
  // TEAM-visibility org-scope check in addMember (AgDR-LOCAL-0023/0028) resolves.
  const seedOrgMembership = async (
    organizationId: bigint,
    userId: bigint,
    status: 'ACTIVE' | 'INVITED' | 'REMOVED' = 'ACTIVE',
  ): Promise<void> => {
    await prisma.organization.upsert({
      where: { id: organizationId },
      update: {},
      create: { id: organizationId, name: `Org ${organizationId}`, createdById: userId },
    });
    await prisma.organizationMembership.create({
      data: { organizationId, userId, role: 'MEMBER', status },
    });
  };

  it('addMember adds a member (creator only)', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    const membership = await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    expect(membership.userId).toBe(MEMBER);
    expect(membership.role).toBe('VIEWER');
  });

  it('addMember throws ForbiddenException if non-creator — even a lab peer', async () => {
    const col = await service.create(fixture('Lab pad', { editPolicy: 'TEAM' }), ORG_A, CREATOR);
    await expect(service.addMember(col.id, MEMBER, 'VIEWER', PEER)).rejects.toThrow(
      ForbiddenException,
    );
  });

  // --- addMember: positive validation of the target (OWASP ASVS V4) ---------

  it('addMember throws NotFoundException when the target user does not exist', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    const GHOST = 999n; // no User row seeded for this id
    await expect(service.addMember(col.id, GHOST, 'VIEWER', CREATOR)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('addMember on a TEAM collection rejects a user not in the owning org (cross-org boundary)', async () => {
    // MEMBER exists but belongs to no org / a different lab — TEAM is org-scoped
    // (AgDR-LOCAL-0023 §Visibility-tier semantics), so it must be refused.
    const col = await service.create(fixture('Lab-wide', { visibility: 'TEAM' }), ORG_A, CREATOR);
    await expect(service.addMember(col.id, MEMBER, 'VIEWER', CREATOR)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('addMember on a TEAM collection accepts an ACTIVE member of the owning org', async () => {
    const col = await service.create(fixture('Lab-wide', { visibility: 'TEAM' }), ORG_A, CREATOR);
    await seedOrgMembership(ORG_A, MEMBER, 'ACTIVE');
    const membership = await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    expect(membership.userId).toBe(MEMBER);
  });

  it('addMember on a TEAM collection rejects a non-ACTIVE (INVITED) org member', async () => {
    const col = await service.create(fixture('Lab-wide', { visibility: 'TEAM' }), ORG_A, CREATOR);
    await seedOrgMembership(ORG_A, MEMBER, 'INVITED');
    await expect(service.addMember(col.id, MEMBER, 'VIEWER', CREATOR)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('addMember on a PRIVATE collection allows a cross-org user (explicit-grant tier, no org-scope)', async () => {
    // PRIVATE keeps the explicit-grant model: a membership IS the legitimate
    // cross-org grant, so the org-scope check must NOT apply here.
    const col = await service.create(fixture('Privée', { visibility: 'PRIVATE' }), ORG_A, CREATOR);
    const membership = await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    expect(membership.userId).toBe(MEMBER);
  });

  it('removeMember removes a member and revokes view (creator only)', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    await service.removeMember(col.id, MEMBER, CREATOR);
    expect(await service.canView(col.id, MEMBER, ORG_B)).toBe(false);
  });

  it('removeMember throws ForbiddenException if non-creator', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    await expect(service.removeMember(col.id, MEMBER, PEER)).rejects.toThrow(ForbiddenException);
  });

  it('removeMember throws NotFoundException for a non-member', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    await expect(service.removeMember(col.id, MEMBER, CREATOR)).rejects.toThrow(NotFoundException);
  });

  it('listMembers returns the memberships for a viewer', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'EDITOR', CREATOR);
    const members = await service.listMembers(col.id, CREATOR, ORG_A);
    expect(members).toHaveLength(1);
    expect(members[0]!.userId).toBe(MEMBER);
    expect(members[0]!.role).toBe('EDITOR');
  });

  it('listMembers is gated by canView — a stranger gets NotFound, a member gets the list', async () => {
    const col = await service.create(fixture(), ORG_A, CREATOR);
    await service.addMember(col.id, MEMBER, 'VIEWER', CREATOR);
    await expect(service.listMembers(col.id, STRANGER, ORG_B)).rejects.toThrow(NotFoundException);
    const seenByMember = await service.listMembers(col.id, MEMBER, ORG_B);
    expect(seenByMember).toHaveLength(1);
  });
});
