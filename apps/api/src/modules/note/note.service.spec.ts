import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { FileStoragePort } from '../../common/storage/file-storage.port';
import { PrismaService } from '../../prisma/prisma.service';
import { NoteService } from './note.service';

describe('NoteService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: NoteService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;
  // AgDR-LOCAL-0023 — collections are org-owned containers; ORG_A owns the shared one.
  const ORG_A = 100n;
  const ORG_B = 200n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const storageMock = {
      store: jest.fn(),
      load: jest.fn(),
      loadStream: jest.fn(),
      remove: jest.fn(),
      removeMany: jest.fn(),
      exists: jest.fn().mockResolvedValue(false),
      presignedUrl: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NoteService,
        PrismaService,
        // Real resolver against the test DB — exercises the AgDR-LOCAL-0023
        // collection-inheritance wiring end to end, not a stub.
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
        { provide: FileStoragePort, useValue: storageMock },
      ],
    }).compile();

    service = module.get(NoteService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.note.deleteMany();
    await prisma.collectionMembership.deleteMany();
    await prisma.collection.deleteMany();
  });

  const fixture = (title = 'Ma note', extra: Record<string, unknown> = {}) => ({
    title,
    content: 'Contenu de la note',
    pinned: false,
    ...extra,
  });

  it('creates a note and retrieves it by id', async () => {
    const note = await service.create(fixture(), OWNER, []);
    const found = await service.findById(note.id, OWNER, []);
    expect(found.title).toBe('Ma note');
    expect(found.content).toBe('Contenu de la note');
  });

  it('findById throws NotFoundException if wrong owner', async () => {
    const note = await service.create(fixture(), OWNER, []);
    await expect(service.findById(note.id, OTHER, [])).rejects.toThrow(NotFoundException);
  });

  it('findAllByOwner isolates by owner', async () => {
    await service.create(fixture('Note A'), OWNER, []);
    await service.create(fixture('Note B'), OTHER, []);
    const results = await service.findAllByOwner(OWNER, []);
    expect(results).toHaveLength(1);
    expect(results[0]!.title).toBe('Note A');
  });

  it('findPagedByOwner returns page and total', async () => {
    await service.create(fixture('Note 1'), OWNER, []);
    await service.create(fixture('Note 2'), OWNER, []);
    const result = await service.findPagedByOwner(OWNER, [], 0, 10);
    expect(result.totalElements).toBe(2);
    expect(result.content).toHaveLength(2);
  });

  it('pinned notes appear first', async () => {
    await service.create(fixture('Normale'), OWNER, []);
    await service.create(fixture('Épinglée', { pinned: true }), OWNER, []);
    const results = await service.findAllByOwner(OWNER, []);
    expect(results[0]!.title).toBe('Épinglée');
  });

  it('update modifies the fields', async () => {
    const note = await service.create(fixture(), OWNER, []);
    const updated = await service.update(note.id, { content: 'Nouveau contenu' }, OWNER, []);
    expect(updated.content).toBe('Nouveau contenu');
  });

  it('togglePin toggles pinned', async () => {
    const note = await service.create(fixture('Test', { pinned: false }), OWNER, []);
    const toggled = await service.togglePin(note.id, OWNER);
    expect(toggled.pinned).toBe(true);
    const toggledBack = await service.togglePin(toggled.id, OWNER);
    expect(toggledBack.pinned).toBe(false);
  });

  it('soft delete — excludes from findAllByOwner', async () => {
    const note = await service.create(fixture(), OWNER, []);
    await service.delete(note.id, OWNER, []);
    const all = await service.findAllByOwner(OWNER, []);
    expect(all).toHaveLength(0);
  });

  it('restore — puts back into findAllByOwner', async () => {
    const note = await service.create(fixture(), OWNER, []);
    await service.delete(note.id, OWNER, []);
    await service.restore(note.id, OWNER);
    const all = await service.findAllByOwner(OWNER, []);
    expect(all).toHaveLength(1);
  });

  it('search finds by title', async () => {
    await service.create(fixture('Protocole PCR'), OWNER, []);
    await service.create(fixture('Réunion équipe'), OWNER, []);
    const results = await service.search(OWNER, [], 'pcr');
    expect(results).toHaveLength(1);
    expect(results[0]!.title).toBe('Protocole PCR');
  });

  it('searchByTags finds by tag', async () => {
    await service.create(fixture('Note taggée', { tags: ['biologie', 'labo'] }), OWNER, []);
    await service.create(fixture('Sans tag'), OWNER, []);
    const results = await service.searchByTags(OWNER, [], 'biologie');
    expect(results).toHaveLength(1);
    expect(results[0]!.title).toBe('Note taggée');
  });

  it('searchPaged returns page and total', async () => {
    await service.create(fixture('Note 1'), OWNER, []);
    await service.create(fixture('Note 2'), OWNER, []);
    const result = await service.searchPaged(OWNER, [], 'note', 0, 10);
    expect(result.totalElements).toBe(2);
    expect(result.content).toHaveLength(2);
  });

  it('openImageStream throws NotFoundException if no image', async () => {
    const note = await service.create(fixture(), OWNER, []);
    await expect(service.openImageStream(note.id, OWNER)).rejects.toThrow(NotFoundException);
  });

  // --- AgDR-LOCAL-0023: records inherit the access of the collection they are filed into ---

  it('findById falls back to collection-inherited access for a collection member', async () => {
    const collection = await prisma.collection.create({
      data: { name: 'Shared notes', moduleId: 'note', organizationId: ORG_A, createdById: OWNER },
    });
    await prisma.collectionMembership.create({
      data: { collectionId: collection.id, userId: OTHER, role: 'VIEWER' },
    });
    const note = await service.create(
      fixture('Partagée', { collectionId: Number(collection.id) }),
      OWNER,
      [ORG_A],
    );

    const found = await service.findById(note.id, OTHER, [ORG_B]);
    expect(found.id).toBe(note.id);
    expect(found.title).toBe('Partagée');

    // Control: without the membership the same cross-user read stays NotFound.
    await prisma.collectionMembership.deleteMany();
    await expect(service.findById(note.id, OTHER, [ORG_B])).rejects.toThrow(NotFoundException);
  });
});
