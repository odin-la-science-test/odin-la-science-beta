import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateStorageLocationDto } from './dto/create-storage-location.dto';
import { StorageLocationService } from './storage-location.service';

describe('StorageLocationService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: StorageLocationService;
  let prisma: PrismaService;
  let auditRecord: jest.Mock;

  const ORG = 1n;
  const OTHER = 2n;
  const USER = 10n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageLocationService,
        PrismaService,
        // Stub the append-only audit log (the chain's DB trigger rejects the
        // afterEach cleanup) — same pattern as the inventory spec.
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(StorageLocationService);
    prisma = module.get(PrismaService);
    auditRecord = module.get<{ record: jest.Mock }>(AuditService).record;
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.storageLocation.deleteMany();
  });

  const dto = (
    name = 'Freezer A',
    type = 'Congelateur',
    extra: Partial<CreateStorageLocationDto> = {},
  ): CreateStorageLocationDto => {
    const base: CreateStorageLocationDto = { name, type };
    return { ...base, ...extra };
  };

  it('generateCode derives the prefix from the type and increments per org', async () => {
    const first = await service.create(dto('Freezer A', 'Congelateur'), ORG, USER);
    const second = await service.create(dto('Freezer B', 'Congelateur'), ORG, USER);
    expect(first.code).toBe('FRZ-1');
    expect(second.code).toBe('FRZ-2');
  });

  it('generateCode falls back to the 3-char uppercased type prefix for unknown types', async () => {
    const created = await service.create(dto('Bench 1', 'Workbench'), ORG, USER);
    expect(created.code).toBe('WOR-1');
  });

  it('generateCode derives from the max, not a COUNT, so deleting a non-highest row never re-issues a live code', async () => {
    const first = await service.create(dto('Freezer A', 'Congelateur'), ORG, USER);
    const second = await service.create(dto('Freezer B', 'Congelateur'), ORG, USER);
    // Delete the FIRST (not the highest): the surviving high code is FRZ-2.
    await service.delete(first.id, ORG, USER);
    const third = await service.create(dto('Freezer C', 'Congelateur'), ORG, USER);
    // COUNT(=1 surviving)+1 would yield FRZ-2 → collision with `second`.
    // max(2)+1 derivation yields FRZ-3.
    expect(second.code).toBe('FRZ-2');
    expect(third.code).toBe('FRZ-3');
  });

  it('generateCode is per-org (each org starts at -1)', async () => {
    const mine = await service.create(dto('Freezer A', 'Congelateur'), ORG, USER);
    const theirs = await service.create(dto('Freezer A', 'Congelateur'), OTHER, USER);
    expect(mine.code).toBe('FRZ-1');
    expect(theirs.code).toBe('FRZ-1');
  });

  it('create rejects a parentLocationId the org does not own', async () => {
    const foreignParent = await service.create(dto('Room', 'Salle'), OTHER, USER);
    await expect(
      service.create(
        dto('Shelf', 'Etagere', { parentLocationId: Number(foreignParent.id) }),
        ORG,
        USER,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('update rejects a location set as its own parent', async () => {
    const loc = await service.create(dto('Room', 'Salle'), ORG, USER);
    await expect(
      service.update(loc.id, { parentLocationId: Number(loc.id) }, ORG, USER),
    ).rejects.toThrow(BadRequestException);
  });

  it('delete is blocked while children exist', async () => {
    const parent = await service.create(dto('Room', 'Salle'), ORG, USER);
    await service.create(
      dto('Freezer', 'Congelateur', { parentLocationId: Number(parent.id) }),
      ORG,
      USER,
    );
    await expect(service.delete(parent.id, ORG, USER)).rejects.toThrow(BadRequestException);
  });

  it('computeFullPath joins the ancestor chain top-down', async () => {
    const room = await service.create(dto('Room 12', 'Salle'), ORG, USER);
    const freezer = await service.create(
      dto('Freezer A', 'Congelateur', { parentLocationId: Number(room.id) }),
      ORG,
      USER,
    );
    const shelf = await service.create(
      dto('Shelf 3', 'Etagere', { parentLocationId: Number(freezer.id) }),
      ORG,
      USER,
    );
    const path = await service.computeFullPath(shelf, ORG);
    expect(path).toBe('Room 12 > Freezer A > Shelf 3');
  });

  it('computeFullPath terminates on a cycle (visited guard)', async () => {
    const a = await service.create(dto('A', 'Salle'), ORG, USER);
    const b = await service.create(
      dto('B', 'Salle', { parentLocationId: Number(a.id) }),
      ORG,
      USER,
    );
    // Force a cycle directly in the DB (the service forbids it on update).
    await prisma.storageLocation.update({
      where: { id: a.id },
      data: { parentLocationId: b.id },
    });
    const refreshed = await service.findById(b.id, ORG);
    const path = await service.computeFullPath(refreshed, ORG);
    // The walk halts instead of looping forever; both names appear once.
    expect(path).toContain('A');
    expect(path).toContain('B');
  });

  it('findById throws NotFoundException for the wrong org', async () => {
    const loc = await service.create(dto(), ORG, USER);
    await expect(service.findById(loc.id, OTHER)).rejects.toThrow(NotFoundException);
  });

  // ─── LOCAL-0032 soft-delete lifecycle (#243) ───

  it('delete soft-deletes — the row survives with deletedAt set but is no longer visible', async () => {
    const loc = await service.create(dto(), ORG, USER);
    await service.delete(loc.id, ORG, USER);
    // findById (deletedAt: null) no longer returns it…
    await expect(service.findById(loc.id, ORG)).rejects.toThrow(NotFoundException);
    // …and findAll excludes it…
    expect(await service.findAllByOwner(ORG)).toHaveLength(0);
    // …but the row physically survives with deletedAt stamped.
    const raw = await prisma.storageLocation.findUnique({ where: { id: loc.id } });
    expect(raw?.deletedAt).toBeInstanceOf(Date);
  });

  it('restore brings a soft-deleted location back into the live set', async () => {
    const loc = await service.create(dto(), ORG, USER);
    await service.delete(loc.id, ORG, USER);
    const restored = await service.restore(loc.id, ORG, USER);
    expect(restored.deletedAt).toBeNull();
    expect(await service.findById(loc.id, ORG)).toMatchObject({ id: loc.id });
  });

  it('restore throws NotFoundException for a live (non-deleted) location', async () => {
    const loc = await service.create(dto(), ORG, USER);
    await expect(service.restore(loc.id, ORG, USER)).rejects.toThrow(NotFoundException);
  });

  it('a soft-deleted code is never reused — generateCode scans deleted rows', async () => {
    const first = await service.create(dto('Freezer A', 'Congelateur'), ORG, USER);
    await service.delete(first.id, ORG, USER); // FRZ-1 now soft-deleted
    const next = await service.create(dto('Freezer B', 'Congelateur'), ORG, USER);
    // The deleted FRZ-1 still occupies its code, so the new one is FRZ-2 — a
    // later restore of FRZ-1 can never collide.
    expect(next.code).toBe('FRZ-2');
  });

  it('a parent with only soft-deleted children can be deleted', async () => {
    const parent = await service.create(dto('Room', 'Salle'), ORG, USER);
    const child = await service.create(
      dto('Freezer', 'Congelateur', { parentLocationId: Number(parent.id) }),
      ORG,
      USER,
    );
    await service.delete(child.id, ORG, USER); // child soft-deleted → no live children
    await expect(service.delete(parent.id, ORG, USER)).resolves.toBeUndefined();
  });

  it('batchDelete soft-deletes org-scoped rows and batchRestore brings them back', async () => {
    const a = await service.create(dto('A', 'Salle'), ORG, USER);
    const b = await service.create(dto('B', 'Salle'), ORG, USER);
    const foreign = await service.create(dto('C', 'Salle'), OTHER, USER);

    const deleted = await service.batchDelete([a.id, b.id, foreign.id], ORG, USER);
    expect(deleted).toBe(2); // the OTHER-org row is not in scope
    expect(await service.findAllByOwner(ORG)).toHaveLength(0);
    expect(await service.findAllByOwner(OTHER)).toHaveLength(1);

    const restored = await service.batchRestore([a.id, b.id], ORG, USER);
    expect(restored).toBe(2);
    expect(await service.findAllByOwner(ORG)).toHaveLength(2);
  });

  it('batch audit uses a structured payload, not a comma-joined targetId (#196)', async () => {
    const a = await service.create(dto('A', 'Salle'), ORG, USER);
    const b = await service.create(dto('B', 'Salle'), ORG, USER);
    auditRecord.mockClear();
    await service.batchDelete([a.id, b.id], ORG, USER);
    expect(auditRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'storage-location.batchDelete',
        targetId: null,
        payload: { ids: [String(a.id), String(b.id)], affected: 2 },
      }),
    );
  });

  it('a failed audit write does not break the committed mutation (fire-and-forget, #197)', async () => {
    const loc = await service.create(dto(), ORG, USER);
    auditRecord.mockRejectedValueOnce(new Error('audit chain down'));
    // The soft-delete must still land even though its audit write throws.
    await expect(service.delete(loc.id, ORG, USER)).resolves.toBeUndefined();
    await expect(service.findById(loc.id, ORG)).rejects.toThrow(NotFoundException);
  });
});
