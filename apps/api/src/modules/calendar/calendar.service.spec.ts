import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CalendarService } from './calendar.service';

describe('CalendarService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: CalendarService;
  let prisma: PrismaService;

  const OWNER = 1n;
  const OTHER = 2n;

  // A one-month window: June 2026.
  const START = new Date('2026-06-01T00:00:00.000Z');
  const END = new Date('2026-06-30T23:59:59.000Z');

  beforeAll(async () => {
    pg = await startTestPostgres();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalendarService,
        PrismaService,
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();
    service = module.get(CalendarService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.calendarEvent.deleteMany();
  });

  const ev = (startAt: string, endAt?: string, title = 'Event') => ({
    title,
    startAt,
    endAt,
  });

  it('creates an event and retrieves it by id', async () => {
    const e = await service.create(
      ev('2026-06-10T09:00:00.000Z', '2026-06-10T10:00:00.000Z'),
      OWNER,
    );
    const found = await service.findById(e.id, OWNER);
    expect(found.title).toBe('Event');
  });

  it('findById throws NotFoundException for the wrong owner', async () => {
    const e = await service.create(ev('2026-06-10T09:00:00.000Z'), OWNER);
    await expect(service.findById(e.id, OTHER)).rejects.toThrow(NotFoundException);
  });

  it('findByRange returns an event fully inside the window', async () => {
    await service.create(ev('2026-06-10T09:00:00.000Z', '2026-06-10T10:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(1);
  });

  // Regression: the previous `startAt >= start AND endAt <= end` form silently
  // dropped any event straddling a window boundary.
  it('findByRange returns an event starting before the window but ending inside it', async () => {
    await service.create(ev('2026-05-30T09:00:00.000Z', '2026-06-02T10:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(1);
  });

  it('findByRange returns a multi-day event spanning the whole window', async () => {
    await service.create(ev('2026-05-15T00:00:00.000Z', '2026-07-15T00:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(1);
  });

  it('findByRange returns an event starting inside the window but ending after it', async () => {
    await service.create(ev('2026-06-29T09:00:00.000Z', '2026-07-03T10:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(1);
  });

  it('findByRange includes an open-ended (no endAt) instant inside the window', async () => {
    await service.create(ev('2026-06-10T09:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(1);
  });

  it('findByRange excludes an open-ended instant before the window', async () => {
    await service.create(ev('2026-05-10T09:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(0);
  });

  it('findByRange excludes events entirely outside the window', async () => {
    await service.create(ev('2026-04-01T09:00:00.000Z', '2026-04-01T10:00:00.000Z'), OWNER);
    await service.create(ev('2026-08-01T09:00:00.000Z', '2026-08-01T10:00:00.000Z'), OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(0);
  });

  it('findByRange isolates by owner', async () => {
    await service.create(ev('2026-06-10T09:00:00.000Z', '2026-06-10T10:00:00.000Z'), OTHER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(0);
  });

  it('findByRange excludes soft-deleted events', async () => {
    const e = await service.create(
      ev('2026-06-10T09:00:00.000Z', '2026-06-10T10:00:00.000Z'),
      OWNER,
    );
    await service.delete(e.id, OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(0);
  });

  it('soft delete then restore round-trips through findByRange', async () => {
    const e = await service.create(
      ev('2026-06-10T09:00:00.000Z', '2026-06-10T10:00:00.000Z'),
      OWNER,
    );
    await service.delete(e.id, OWNER);
    await service.restore(e.id, OWNER);
    expect(await service.findByRange(OWNER, START, END)).toHaveLength(1);
  });

  it('search matches title, description and location case-insensitively', async () => {
    await service.create({ title: 'Team standup', startAt: '2026-06-10T09:00:00.000Z' }, OWNER);
    await service.create(
      {
        title: 'Other',
        startAt: '2026-06-11T09:00:00.000Z',
        location: 'STANDUP room',
      },
      OWNER,
    );
    expect(await service.search(OWNER, 'standup')).toHaveLength(2);
  });
});
