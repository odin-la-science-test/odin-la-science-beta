import { Test, type TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from './activity.service';

// Unit test (mocked Prisma): the service is a thin read-model projection over
// AuditLog (AgDR-LOCAL-0032). The logic worth testing is that it PREFERS the
// canonical entity-grained trail (`<slug>.<verb>`) and only falls back to the
// request-grained route segment when no entity-grained rows exist — so a migrated
// module shows a clean trail with no duplicate raw-HTTP rows.
describe('ActivityService', () => {
  let service: ActivityService;
  const findMany = jest.fn();

  beforeEach(async () => {
    findMany.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ActivityService,
        { provide: PrismaService, useValue: { auditLog: { findMany } } },
      ],
    }).compile();
    service = module.get(ActivityService);
  });

  it('prefers the entity-grained trail (actor-scoped, newest first, capped at 100)', async () => {
    const rows = [{ id: 1n }];
    findMany.mockResolvedValue(rows);

    const result = await service.findForEntity('note', 'abc', 7n);

    expect(result).toBe(rows);
    // Entity-grained rows present → no fallback query.
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({
      where: { targetType: 'note', targetId: 'abc', actorId: 7n },
      orderBy: { occurredAt: 'desc' },
      take: 100,
    });
  });

  it('falls back to the request-grained route segment when no entity-grained rows', async () => {
    const fallback = [{ id: 2n }];
    findMany.mockResolvedValueOnce([]).mockResolvedValueOnce(fallback);

    const result = await service.findForEntity('note', 'abc', 7n);

    expect(result).toBe(fallback);
    expect(findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({ targetType: 'note' }),
      }),
    );
    expect(findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({ targetType: 'notes' }),
      }),
    );
  });

  it.each([
    ['note', 'notes'], // default → append "s"
    ['phylogeny', 'phylogenies'], // ends with "y" → "ies"
    ['references', 'references'], // already plural (ends with "s") → unchanged
  ])('derives the fallback route segment "%s" → "%s"', async (slug, plural) => {
    findMany.mockResolvedValue([]); // force the fallback path

    await service.findForEntity(slug, 'id', 1n);

    expect(findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({ targetType: plural }),
      }),
    );
  });
});
