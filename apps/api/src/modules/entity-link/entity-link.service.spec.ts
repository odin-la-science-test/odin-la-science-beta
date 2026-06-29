import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { EntityOwnershipResolver } from '../../common/collection/entity-ownership-resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { type CreateEntityLinkDto } from './dto/create-entity-link.dto';
import { EntityLinkService } from './entity-link.service';

describe('EntityLinkService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: EntityLinkService;
  let prisma: PrismaService;

  // The edge ROW is still owner-scoped by the creating USER (OWNER/OTHER).
  const OWNER = 1n;
  const OTHER = 2n;
  // AgDR-LOCAL-0038: endpoints are ORG-owned. ORG is the caller's active lab;
  // ORG_OTHER is a different lab — the cross-org BOPLA negative case targets it.
  const ORG = 10n;
  const ORG_OTHER = 20n;

  // Seeded entity ids, populated in beforeEach. `*Owner` entities belong to
  // ORG; `*Other` to ORG_OTHER — the cross-org BOPLA negative case targets one.
  let sopOwner: bigint;
  let phyloOwner: bigint;
  let sopOther: bigint;

  beforeAll(async () => {
    pg = await startTestPostgres();
    const module: TestingModule = await Test.createTestingModule({
      providers: [EntityLinkService, EntityOwnershipResolver, AuditService, PrismaService],
    }).compile();

    service = module.get(EntityLinkService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 90_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  beforeEach(async () => {
    const sop = (organizationId: bigint) =>
      prisma.standardProcedure.create({
        data: { title: 'SOP', version: '1', organizationId },
      });
    const phylo = (organizationId: bigint) =>
      prisma.phyloTree.create({
        data: { name: 'Tree', method: 'NJ', organizationId },
      });

    sopOwner = (await sop(ORG)).id;
    phyloOwner = (await phylo(ORG)).id;
    sopOther = (await sop(ORG_OTHER)).id;
  });

  afterEach(async () => {
    await prisma.entityLink.deleteMany();
    await prisma.standardProcedure.deleteMany();
    await prisma.phyloTree.deleteMany();
  });

  const edge = (over: Partial<CreateEntityLinkDto> = {}): CreateEntityLinkDto => ({
    sourceType: 'sop',
    sourceId: Number(sopOwner),
    targetType: 'phylogeny',
    targetId: Number(phyloOwner),
    linkType: 'relates-to',
    ...over,
  });

  it('creates an edge when the caller’s org owns BOTH endpoints', async () => {
    const created = await service.create(edge(), OWNER, ORG);
    expect(created.sourceType).toBe('sop');
    expect(created.targetType).toBe('phylogeny');
    const found = await service.findById(created.id, OWNER);
    expect(found.linkType).toBe('relates-to');
  });

  // ── THE CRITICAL BOPLA NEGATIVE TEST (OWASP API3:2023, audit #464 class) ──
  it('rejects (403) creating an edge to ANOTHER org’s entity', async () => {
    // ORG owns the source (sopOwner) but the target sop belongs to ORG_OTHER.
    await expect(
      service.create(edge({ targetType: 'sop', targetId: Number(sopOther) }), OWNER, ORG),
    ).rejects.toBeInstanceOf(ForbiddenException);
    // The edge must NOT have been persisted (no leak).
    const all = await service.findAllByOwner(OWNER);
    expect(all).toHaveLength(0);
  });

  it('rejects (403) when the source belongs to another org', async () => {
    await expect(
      service.create(edge({ sourceType: 'sop', sourceId: Number(sopOther) }), OWNER, ORG),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects (403, fail-closed) an endpoint slug with no registered resolver', async () => {
    // `note` is a valid morph-map slug but has NO ownership resolver → fail closed.
    await expect(
      service.create(edge({ targetType: 'note', targetId: 999 }), OWNER, ORG),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects (403) when the target entity does not exist', async () => {
    await expect(service.create(edge({ targetId: 999_999 }), OWNER, ORG)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('findByEntity returns edges in BOTH directions (source and target)', async () => {
    // sopOwner is the SOURCE here.
    await service.create(edge(), OWNER, ORG);
    // sopOwner is the TARGET here (phylo → sop).
    await service.create(
      edge({
        sourceType: 'phylogeny',
        sourceId: Number(phyloOwner),
        targetType: 'sop',
        targetId: Number(sopOwner),
        linkType: 'derived-from',
      }),
      OWNER,
      ORG,
    );
    const touching = await service.findByEntity('sop', sopOwner, OWNER);
    expect(touching).toHaveLength(2);
    const linkTypes = touching.map((e) => e.linkType).sort((a, b) => a.localeCompare(b));
    expect(linkTypes).toEqual(['derived-from', 'relates-to']);
  });

  it('restore-on-recreate: recreating a soft-deleted edge revives the same row', async () => {
    const first = await service.create(edge(), OWNER, ORG);
    await service.delete(first.id, OWNER);

    const recreated = await service.create(edge(), OWNER, ORG);
    // Same row id (restored, not duplicated) — the @@unique 5-tuple is idempotent.
    expect(recreated.id).toBe(first.id);
    expect(recreated.deletedAt).toBeNull();

    const active = await service.findAllByOwner(OWNER);
    expect(active).toHaveLength(1);
  });

  it('soft delete excludes the edge from findAllByOwner; restore brings it back', async () => {
    const created = await service.create(edge(), OWNER, ORG);
    await service.delete(created.id, OWNER);
    expect(await service.findAllByOwner(OWNER)).toHaveLength(0);
    await service.restore(created.id, OWNER);
    expect(await service.findAllByOwner(OWNER)).toHaveLength(1);
  });

  it('findById throws NotFound for an edge owned by another user', async () => {
    const created = await service.create(edge(), OWNER, ORG);
    await expect(service.findById(created.id, OTHER)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('findPagedByOwner returns page and total, owner-isolated', async () => {
    await service.create(edge(), OWNER, ORG);
    const result = await service.findPagedByOwner(OWNER, 0, 10);
    expect(result.totalElements).toBe(1);
    expect(result.content).toHaveLength(1);
    expect(await service.findPagedByOwner(OTHER, 0, 10)).toMatchObject({
      totalElements: 0,
    });
  });

  it('search finds an edge by its linkType / endpoint slug', async () => {
    await service.create(edge({ linkType: 'cites' }), OWNER, ORG);
    expect(await service.search(OWNER, 'cites')).toHaveLength(1);
    expect(await service.search(OWNER, 'phylogeny')).toHaveLength(1);
    expect(await service.search(OWNER, 'no-such-term')).toHaveLength(0);
  });
});
