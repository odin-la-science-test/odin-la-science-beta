import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { ContactService } from './contact.service';

describe('ContactService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: ContactService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;
  // AgDR-LOCAL-0023 — collections are org-owned containers; ORG_A owns the shared one.
  const ORG_A = 100n;
  const ORG_B = 200n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(ContactService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.contact.deleteMany();
    await prisma.collectionMembership.deleteMany();
    await prisma.collection.deleteMany();
  });

  const fixture = (firstName = 'Alice', extra: Record<string, unknown> = {}) => ({
    firstName,
    lastName: 'Dupont',
    email: `${firstName.toLowerCase()}@cnrs.fr`,
    organization: 'CNRS',
    jobTitle: 'Chercheuse',
    favorite: false,
    ...extra,
  });

  it('creates a contact and retrieves it by id', async () => {
    const c = await service.create(fixture(), OWNER, []);
    const found = await service.findById(c.id, OWNER, []);
    expect(found.firstName).toBe('Alice');
    expect(found.organization).toBe('CNRS');
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const c = await service.create(fixture(), OWNER, []);
    await expect(service.findById(c.id, OTHER, [])).rejects.toThrow(NotFoundException);
  });

  it('findAllByOwner isolates by owner', async () => {
    await service.create(fixture('Alice'), OWNER, []);
    await service.create(fixture('Bob'), OTHER, []);
    const results = await service.findAllByOwner(OWNER, []);
    expect(results).toHaveLength(1);
    expect(results[0]!.firstName).toBe('Alice');
  });

  it('findPagedByOwner returns page and total', async () => {
    await service.create(fixture('Alice'), OWNER, []);
    await service.create(fixture('Bob'), OWNER, []);
    const result = await service.findPagedByOwner(OWNER, [], 0, 10);
    expect(result.totalElements).toBe(2);
    expect(result.content).toHaveLength(2);
  });

  it('update modifies the fields', async () => {
    const c = await service.create(fixture(), OWNER, []);
    const updated = await service.update(c.id, { organization: 'INSERM' }, OWNER, []);
    expect(updated.organization).toBe('INSERM');
  });

  it('toggleFavorite toggles the favorite flag', async () => {
    const c = await service.create(fixture('Alice', { favorite: false }), OWNER, []);
    const toggled = await service.toggleFavorite(c.id, OWNER);
    expect(toggled.favorite).toBe(true);
    const toggledBack = await service.toggleFavorite(toggled.id, OWNER);
    expect(toggledBack.favorite).toBe(false);
  });

  it('soft delete — excludes from findAllByOwner', async () => {
    const c = await service.create(fixture(), OWNER, []);
    await service.delete(c.id, OWNER, []);
    const all = await service.findAllByOwner(OWNER, []);
    expect(all).toHaveLength(0);
  });

  it('restore — puts back into findAllByOwner', async () => {
    const c = await service.create(fixture(), OWNER, []);
    await service.delete(c.id, OWNER, []);
    await service.restore(c.id, OWNER);
    const all = await service.findAllByOwner(OWNER, []);
    expect(all).toHaveLength(1);
  });

  it('search finds by first name', async () => {
    await service.create(fixture('Alice'), OWNER, []);
    await service.create(fixture('Bob'), OWNER, []);
    const results = await service.search(OWNER, [], 'ali');
    expect(results).toHaveLength(1);
    expect(results[0]!.firstName).toBe('Alice');
  });

  it('searchPaged returns page and total', async () => {
    await service.create(fixture('Alice'), OWNER, []);
    await service.create(fixture('Bob'), OWNER, []);
    const result = await service.searchPaged(OWNER, [], 'c', 0, 10);
    expect(result.totalElements).toBeGreaterThanOrEqual(1);
  });

  it('search isolates by owner', async () => {
    await service.create(fixture('Alice'), OWNER, []);
    await service.create(fixture('Alice', { email: 'alice2@cnrs.fr' }), OTHER, []);
    const results = await service.search(OWNER, [], 'alice');
    expect(results).toHaveLength(1);
  });

  // --- AgDR-LOCAL-0023: records inherit the access of the collection they are filed into ---

  it('findById falls back to collection-inherited access for a collection member', async () => {
    // OWNER files a contact into an ORG_A collection; OTHER (no org overlap) holds
    // a VIEWER membership on that collection — the record must be reachable
    // through the module endpoint (findById fallback).
    const collection = await prisma.collection.create({
      data: {
        name: 'Shared contacts',
        moduleId: 'contact',
        organizationId: ORG_A,
        createdById: OWNER,
      },
    });
    await prisma.collectionMembership.create({
      data: { collectionId: collection.id, userId: OTHER, role: 'VIEWER' },
    });
    const c = await service.create(
      fixture('Alice', { collectionId: Number(collection.id) }),
      OWNER,
      [ORG_A],
    );

    const found = await service.findById(c.id, OTHER, [ORG_B]);
    expect(found.id).toBe(c.id);
    expect(found.firstName).toBe('Alice');

    // Control: without the membership the same cross-user read stays NotFound.
    await prisma.collectionMembership.deleteMany();
    await expect(service.findById(c.id, OTHER, [ORG_B])).rejects.toThrow(NotFoundException);
  });

  it('findAllByOwner unions in records of TEAM-visible collections of the active org', async () => {
    // OWNER (member of ORG_A) files a contact into an ORG_A collection; OTHER's
    // active org is also ORG_A — the TEAM tier makes the record show up in the list.
    const collection = await prisma.collection.create({
      data: {
        name: 'Lab contacts',
        moduleId: 'contact',
        organizationId: ORG_A,
        createdById: OWNER,
      },
    });
    await service.create(fixture('Alice', { collectionId: Number(collection.id) }), OWNER, [ORG_A]);
    await service.create(fixture('Bob'), OWNER, []);

    const results = await service.findAllByOwner(OTHER, [ORG_A]);
    expect(results).toHaveLength(1);
    expect(results[0]!.firstName).toBe('Alice');
  });
});
