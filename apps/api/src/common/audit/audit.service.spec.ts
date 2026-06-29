import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from './audit.service';

const GENESIS_HASH = '0'.repeat(64);

describe('AuditService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: AuditService;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [AuditService, PrismaService],
    }).compile();

    service = module.get(AuditService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    // Append-only triggers block both DELETE (row-level) and TRUNCATE (statement-
    // level, audit_log_no_truncate migration). Disable the truncate guard only to
    // reset between tests, then re-enable it.
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" DISABLE TRIGGER audit_log_no_truncate');
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "audit_log" RESTART IDENTITY');
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" ENABLE TRIGGER audit_log_no_truncate');
  });

  const entry = (action: string) => ({
    actorId: 1n,
    actorType: 'user',
    action,
    targetType: 'contact',
    targetId: '42',
    payload: { statusCode: 200 },
    ipAddress: '127.0.0.1',
    userAgent: 'jest',
  });

  it('appends a row and builds a valid genesis-anchored chain', async () => {
    await service.record(entry('POST /api/v1/contacts'));
    const rows = await prisma.auditLog.findMany({ orderBy: { id: 'asc' } });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.prevHash).toBe(GENESIS_HASH);
    expect(rows[0]!.rowHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await service.verifyChain()).toBeNull();
  });

  it('chains multiple rows (each prevHash = previous rowHash)', async () => {
    await service.record(entry('POST /api/v1/contacts'));
    await service.record(entry('PATCH /api/v1/contacts/42'));
    await service.record(entry('DELETE /api/v1/contacts/42'));
    const rows = await prisma.auditLog.findMany({ orderBy: { id: 'asc' } });
    expect(rows).toHaveLength(3);
    expect(rows[1]!.prevHash).toBe(rows[0]!.rowHash);
    expect(rows[2]!.prevHash).toBe(rows[1]!.rowHash);
    expect(await service.verifyChain()).toBeNull();
  });

  it('rejects UPDATE via the append-only trigger', async () => {
    await service.record(entry('POST /api/v1/contacts'));
    await expect(
      prisma.$executeRawUnsafe(`UPDATE "audit_log" SET action = 'tampered' WHERE id = 1`),
    ).rejects.toThrow(/append-only/i);
  });

  it('rejects DELETE via the append-only trigger', async () => {
    await service.record(entry('POST /api/v1/contacts'));
    await expect(prisma.$executeRawUnsafe(`DELETE FROM "audit_log" WHERE id = 1`)).rejects.toThrow(
      /append-only/i,
    );
  });

  it('verifyChain detects a tampered row (trigger disabled to simulate breach)', async () => {
    await service.record(entry('POST /api/v1/contacts'));
    await service.record(entry('PATCH /api/v1/contacts/42'));

    // Simulate an attacker with raw table access bypassing the trigger.
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" DISABLE TRIGGER audit_log_no_modify');
    try {
      await prisma.$executeRawUnsafe(`UPDATE "audit_log" SET action = 'tampered' WHERE id = 1`);
    } finally {
      await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" ENABLE TRIGGER audit_log_no_modify');
    }

    expect(await service.verifyChain()).toBe(1n);
  });
});
