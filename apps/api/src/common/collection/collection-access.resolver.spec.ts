import { Test, type TestingModule } from '@nestjs/testing';
import type { Prisma } from '@prisma/client';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { CollectionAccessResolver } from './collection-access.resolver';

describe('CollectionAccessResolver (integration)', () => {
  let pg: TestPostgresHandle;
  let resolver: CollectionAccessResolver;
  let prisma: PrismaService;

  // Users — plain ids; collection FKs are app-layer (AgDR-LOCAL-0023, mirrors 0038).
  const CREATOR = 1n;
  const PEER = 2n; // same lab (orgIds include the owning org)
  const STRANGER = 3n; // a different, independent lab
  const MEMBER = 4n; // cross-org user granted an explicit CollectionMembership

  const ORG_A = 10n;
  const ORG_B = 20n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [CollectionAccessResolver, PrismaService],
    }).compile();

    resolver = module.get(CollectionAccessResolver);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.collectionMembership.deleteMany();
    await prisma.collection.deleteMany();
  });

  const makeCollection = (extra: Partial<Prisma.CollectionUncheckedCreateInput> = {}) =>
    prisma.collection.create({
      data: {
        name: 'Col',
        moduleId: 'contact',
        organizationId: ORG_A,
        createdById: CREATOR,
        ...extra,
      },
    });

  const addMembership = (collectionId: bigint, userId: bigint, role: 'VIEWER' | 'EDITOR') =>
    prisma.collectionMembership.create({ data: { collectionId, userId, role } });

  const numeric = (a: bigint, b: bigint): number => Number(a - b);

  // --- viewableCollectionIdsForModule ---------------------------------------

  it('viewableCollectionIdsForModule unions own-org and membership ids, excluding foreign orgs', async () => {
    const own = await makeCollection({ name: 'Own org' });
    const shared = await makeCollection({
      name: 'Shared via membership',
      organizationId: ORG_B,
      createdById: STRANGER,
    });
    await addMembership(shared.id, PEER, 'VIEWER');
    await makeCollection({ name: 'Foreign', organizationId: ORG_B, createdById: STRANGER });

    const ids = await resolver.viewableCollectionIdsForModule(PEER, [ORG_A], 'contact');
    expect([...ids].sort(numeric)).toEqual([own.id, shared.id].sort(numeric));
  });

  it('viewableCollectionIdsForModule excludes soft-deleted collections', async () => {
    await makeCollection({ name: 'Deleted', deletedAt: new Date() });
    const live = await makeCollection({ name: 'Live' });
    const ids = await resolver.viewableCollectionIdsForModule(CREATOR, [ORG_A], 'contact');
    expect(ids).toEqual([live.id]);
  });

  it('viewableCollectionIdsForModule scopes to the requested moduleId', async () => {
    await makeCollection({ name: 'Notes col', moduleId: 'note' });
    const contacts = await makeCollection({ name: 'Contacts col' });
    const ids = await resolver.viewableCollectionIdsForModule(CREATOR, [ORG_A], 'contact');
    expect(ids).toEqual([contacts.id]);
  });

  it('viewableCollectionIdsForModule dedupes a collection both org-owned and membered', async () => {
    const col = await makeCollection();
    await addMembership(col.id, PEER, 'EDITOR');
    const ids = await resolver.viewableCollectionIdsForModule(PEER, [ORG_A], 'contact');
    expect(ids).toEqual([col.id]);
  });

  it('viewableCollectionIdsForModule covers every active org of the caller', async () => {
    const a = await makeCollection({ name: 'In A' });
    const b = await makeCollection({ name: 'In B', organizationId: ORG_B, createdById: STRANGER });
    const ids = await resolver.viewableCollectionIdsForModule(PEER, [ORG_A, ORG_B], 'contact');
    expect([...ids].sort(numeric)).toEqual([a.id, b.id].sort(numeric));
  });

  // --- canViewCollection ------------------------------------------------------

  it('canViewCollection: creator can view even outside their current orgs', async () => {
    const col = await makeCollection();
    expect(await resolver.canViewCollection(col.id, CREATOR, [])).toBe(true);
  });

  it('canViewCollection: an owning-org member can view (TEAM tier = the whole lab)', async () => {
    const col = await makeCollection();
    expect(await resolver.canViewCollection(col.id, PEER, [ORG_A])).toBe(true);
  });

  it('canViewCollection: a collection member from another org can view', async () => {
    const col = await makeCollection();
    await addMembership(col.id, MEMBER, 'VIEWER');
    expect(await resolver.canViewCollection(col.id, MEMBER, [ORG_B])).toBe(true);
  });

  it('canViewCollection: a stranger cannot view — even a PUBLIC-flagged collection', async () => {
    // PUBLIC is not an implicit cross-tenant grant (AgDR-LOCAL-0023); publishing
    // goes through the explicit quickshare share-link path.
    const col = await makeCollection({ visibility: 'PUBLIC' });
    expect(await resolver.canViewCollection(col.id, STRANGER, [ORG_B])).toBe(false);
  });

  it('canViewCollection: null/undefined collectionId resolves to false', async () => {
    expect(await resolver.canViewCollection(null, CREATOR, [ORG_A])).toBe(false);
    expect(await resolver.canViewCollection(undefined, CREATOR, [ORG_A])).toBe(false);
  });

  it('canViewCollection: soft-deleted or unknown collections resolve to false', async () => {
    const col = await makeCollection({ deletedAt: new Date() });
    expect(await resolver.canViewCollection(col.id, CREATOR, [ORG_A])).toBe(false);
    expect(await resolver.canViewCollection(99999n, CREATOR, [ORG_A])).toBe(false);
  });

  // --- canEditCollection ------------------------------------------------------

  it('canEditCollection: OWNER_ONLY — only the creator edits', async () => {
    const col = await makeCollection({ editPolicy: 'OWNER_ONLY' });
    await addMembership(col.id, MEMBER, 'EDITOR');
    expect(await resolver.canEditCollection(col.id, CREATOR, [ORG_A])).toBe(true);
    expect(await resolver.canEditCollection(col.id, PEER, [ORG_A])).toBe(false);
    expect(await resolver.canEditCollection(col.id, MEMBER, [ORG_B])).toBe(false);
  });

  it('canEditCollection: COLLABORATORS — requires the EDITOR membership role', async () => {
    const col = await makeCollection({ editPolicy: 'COLLABORATORS' });
    await addMembership(col.id, MEMBER, 'EDITOR');
    await addMembership(col.id, STRANGER, 'VIEWER');
    expect(await resolver.canEditCollection(col.id, MEMBER, [ORG_B])).toBe(true);
    expect(await resolver.canEditCollection(col.id, STRANGER, [ORG_B])).toBe(false);
    // org membership alone is not enough under COLLABORATORS
    expect(await resolver.canEditCollection(col.id, PEER, [ORG_A])).toBe(false);
  });

  it('canEditCollection: TEAM — the owning org edits, outsiders do not', async () => {
    const col = await makeCollection({ editPolicy: 'TEAM' });
    expect(await resolver.canEditCollection(col.id, PEER, [ORG_A])).toBe(true);
    expect(await resolver.canEditCollection(col.id, STRANGER, [ORG_B])).toBe(false);
  });

  it('canEditCollection: null collectionId resolves to false', async () => {
    expect(await resolver.canEditCollection(null, CREATOR, [ORG_A])).toBe(false);
    expect(await resolver.canEditCollection(undefined, CREATOR, [ORG_A])).toBe(false);
  });

  it('canEditCollection: a soft-deleted collection is not editable, even by its creator', async () => {
    const col = await makeCollection({ deletedAt: new Date() });
    expect(await resolver.canEditCollection(col.id, CREATOR, [ORG_A])).toBe(false);
  });

  // --- editableCollectionIds (batched) ----------------------------------------

  it('editableCollectionIds returns the editable subset of a batch', async () => {
    const ownerOnly = await makeCollection({ editPolicy: 'OWNER_ONLY' });
    const collaborators = await makeCollection({ editPolicy: 'COLLABORATORS' });
    const team = await makeCollection({ editPolicy: 'TEAM' });
    const foreignTeam = await makeCollection({
      editPolicy: 'TEAM',
      organizationId: ORG_B,
      createdById: STRANGER,
    });
    await addMembership(collaborators.id, PEER, 'EDITOR');

    const editable = await resolver.editableCollectionIds(
      [ownerOnly.id, collaborators.id, team.id, foreignTeam.id],
      PEER,
      [ORG_A],
    );
    expect(editable.has(ownerOnly.id)).toBe(false);
    expect(editable.has(collaborators.id)).toBe(true);
    expect(editable.has(team.id)).toBe(true);
    expect(editable.has(foreignTeam.id)).toBe(false);
  });

  it('editableCollectionIds returns an empty set for an empty input', async () => {
    const editable = await resolver.editableCollectionIds([], PEER, [ORG_A]);
    expect(editable.size).toBe(0);
  });
});
