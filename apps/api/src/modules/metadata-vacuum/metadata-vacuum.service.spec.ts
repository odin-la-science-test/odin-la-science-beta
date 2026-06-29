import { type PinoLogger } from 'nestjs-pino';

import { type PrismaService } from '../../prisma/prisma.service';
import { type EntityExistenceResolver, type ExistenceResult } from './entity-existence.resolver';
import { MetadataVacuumService } from './metadata-vacuum.service';

interface Row {
  id: bigint;
  entityType: string;
  entityId: bigint;
}

/** A mock Prisma delegate exposing only the findMany/updateMany the vacuum uses. */
function makeDelegate(firstPage: Row[] = []) {
  return {
    findMany: jest
      .fn<Promise<Row[]>, [unknown]>()
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValue([]),
    updateMany: jest
      .fn<Promise<{ count: number }>, [{ where: { id: { in: bigint[] } } }]>()
      .mockImplementation((args) => Promise.resolve({ count: args.where.id.in.length })),
  };
}

describe('MetadataVacuumService', () => {
  let logger: PinoLogger;
  let resolver: { check: jest.Mock<Promise<ExistenceResult>, [string, bigint]> };
  let annotation: ReturnType<typeof makeDelegate>;
  let signetItem: ReturnType<typeof makeDelegate>;
  let userFavorite: ReturnType<typeof makeDelegate>;
  let archiveEntry: ReturnType<typeof makeDelegate>;
  let service: MetadataVacuumService;

  beforeEach(() => {
    logger = { info: jest.fn(), error: jest.fn() } as unknown as PinoLogger;
    resolver = { check: jest.fn() };
    annotation = makeDelegate();
    signetItem = makeDelegate();
    userFavorite = makeDelegate();
    archiveEntry = makeDelegate();
    const prisma = {
      annotation,
      signetItem,
      userFavorite,
      archiveEntry,
    } as unknown as PrismaService;
    service = new MetadataVacuumService(
      logger,
      prisma,
      resolver as unknown as EntityExistenceResolver,
    );
  });

  it('soft-deletes only rows whose target is gone; keeps exists; skips unresolvable (fail-closed)', async () => {
    annotation.findMany
      .mockReset()
      .mockResolvedValueOnce([
        { id: 1n, entityType: 'bacterium', entityId: 10n }, // gone -> vacuum
        { id: 2n, entityType: 'project', entityId: 20n }, // exists -> keep
        { id: 3n, entityType: 'history', entityId: 30n }, // unresolvable -> skip
      ])
      .mockResolvedValue([]);
    const verdicts: Record<string, ExistenceResult> = { bacterium: 'gone', project: 'exists' };
    resolver.check.mockImplementation((t) => Promise.resolve(verdicts[t] ?? 'unresolvable'));

    const summary = await service.vacuum();

    // Only the gone row is soft-deleted, via updateMany (never a hard delete).
    expect(annotation.updateMany).toHaveBeenCalledTimes(1);
    expect(annotation.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [1n] } },
      data: { deletedAt: expect.any(Date) },
    });
    expect(summary.tables.annotation).toEqual({ scanned: 3, vacuumed: 1, unresolvable: 1 });
    expect(summary.totalScanned).toBe(3);
    expect(summary.totalVacuumed).toBe(1);
    expect(summary.totalUnresolvable).toBe(1);
  });

  it('checks each distinct (entityType, entityId) once across rows and tables (shared cache)', async () => {
    annotation.findMany
      .mockReset()
      .mockResolvedValueOnce([
        { id: 1n, entityType: 'bacterium', entityId: 10n },
        { id: 2n, entityType: 'bacterium', entityId: 10n }, // same ref, same table
      ])
      .mockResolvedValue([]);
    signetItem.findMany
      .mockReset()
      .mockResolvedValueOnce([{ id: 9n, entityType: 'bacterium', entityId: 10n }]) // same ref, other table
      .mockResolvedValue([]);
    resolver.check.mockResolvedValue('gone');

    await service.vacuum();

    expect(resolver.check).toHaveBeenCalledTimes(1);
    expect(annotation.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [1n, 2n] } },
      data: { deletedAt: expect.any(Date) },
    });
    expect(signetItem.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [9n] } },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it('cursor-pages a table that exceeds one batch', async () => {
    const page1: Row[] = Array.from({ length: 500 }, (_, i) => ({
      id: BigInt(i + 1),
      entityType: 'project',
      entityId: 1n,
    }));
    annotation.findMany
      .mockReset()
      .mockResolvedValueOnce(page1)
      .mockResolvedValueOnce([{ id: 501n, entityType: 'project', entityId: 1n }])
      .mockResolvedValue([]);
    resolver.check.mockResolvedValue('exists');

    const summary = await service.vacuum();

    expect(annotation.findMany).toHaveBeenCalledTimes(2);
    // 2nd page is fetched with a cursor past the last id of page 1.
    expect(annotation.findMany.mock.calls[1]![0]).toMatchObject({
      where: { deletedAt: null, id: { gt: 500n } },
    });
    expect(summary.tables.annotation.scanned).toBe(501);
    expect(summary.tables.annotation.vacuumed).toBe(0);
  });

  it('does nothing when every table is empty', async () => {
    const summary = await service.vacuum();

    expect(resolver.check).not.toHaveBeenCalled();
    expect(annotation.updateMany).not.toHaveBeenCalled();
    expect(summary.totalScanned).toBe(0);
    expect(summary.totalVacuumed).toBe(0);
  });
});
