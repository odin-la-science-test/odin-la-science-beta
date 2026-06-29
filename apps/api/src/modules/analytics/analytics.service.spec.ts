import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { PrismaService } from '../../prisma/prisma.service';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: AnalyticsService;
  let prisma: PrismaService;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [AnalyticsService, PrismaService],
    }).compile();

    service = module.get(AnalyticsService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 120_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.eventLog.deleteMany();
  });

  it('emits a domain event to event_log with sensible defaults', async () => {
    await service.emit({ name: 'user.registered', actorId: 1n });

    const rows = await prisma.eventLog.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('user.registered');
    expect(rows[0].actorId).toBe(1n);
    expect(rows[0].payload).toEqual({});
    expect(rows[0].occurredAt).toBeInstanceOf(Date);
  });

  it('stores the provided payload and occurredAt', async () => {
    const occurredAt = new Date('2026-01-02T03:04:05.000Z');

    await service.emit({
      name: 'course.published',
      actorId: 42n,
      payload: { courseId: 7, visibility: 'public' },
      occurredAt,
    });

    const row = await prisma.eventLog.findFirstOrThrow();
    expect(row.payload).toEqual({ courseId: 7, visibility: 'public' });
    expect(row.occurredAt.toISOString()).toBe(occurredAt.toISOString());
  });

  it('defaults actorId to null for system events', async () => {
    await service.emit({ name: 'system.maintenance.started' });

    const row = await prisma.eventLog.findFirstOrThrow();
    expect(row.actorId).toBeNull();
  });

  it('rolls the event back with its enclosing transaction (outbox guarantee)', async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await service.emit({ name: 'order.placed', actorId: 5n, tx });
        throw new Error('force rollback');
      }),
    ).rejects.toThrow('force rollback');

    const rows = await prisma.eventLog.findMany();
    expect(rows).toHaveLength(0);
  });

  it('persists the event when the enclosing transaction commits', async () => {
    await prisma.$transaction(async (tx) => {
      await service.emit({ name: 'order.placed', actorId: 5n, tx });
    });

    const rows = await prisma.eventLog.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('order.placed');
  });
});
