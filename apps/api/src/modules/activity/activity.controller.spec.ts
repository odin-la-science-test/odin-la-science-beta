import { Test, type TestingModule } from '@nestjs/testing';

import type { AuthUser } from '../../auth/jwt.strategy';
import { ActivityController } from './activity.controller';
import { ActivityService } from './activity.service';

// Unit test (mocked service): the controller scopes the query to the current
// user and projects AuditLog rows into the {data,meta} collection envelope
// (AgDR-0076), narrowing bigint ids to number and preserving nulls.
describe('ActivityController', () => {
  let controller: ActivityController;
  const findForEntity = jest.fn();
  const user = { id: '42' } as unknown as AuthUser;

  beforeEach(async () => {
    findForEntity.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ActivityController],
      providers: [{ provide: ActivityService, useValue: { findForEntity } }],
    }).compile();
    controller = module.get(ActivityController);
  });

  it('scopes by the current user and maps rows to ActivityDto', async () => {
    const occurredAt = new Date('2026-06-06T10:00:00Z');
    findForEntity.mockResolvedValue([
      {
        id: 5n,
        action: 'note.delete',
        targetType: 'note',
        targetId: 'abc',
        actorId: 42n,
        occurredAt,
      },
    ]);

    const res = await controller.findForEntity('note', 'abc', user);

    expect(findForEntity).toHaveBeenCalledWith('note', 'abc', 42n);
    expect(res.meta.total).toBe(1);
    expect(res.data).toEqual([
      {
        id: 5,
        action: 'note.delete',
        entityType: 'note',
        entityId: 'abc',
        actorId: 42,
        occurredAt,
      },
    ]);
  });

  it('preserves a null actorId (system / unattributed action)', async () => {
    findForEntity.mockResolvedValue([
      {
        id: 1n,
        action: 'note.purge',
        targetType: null,
        targetId: null,
        actorId: null,
        occurredAt: new Date('2026-06-06T11:00:00Z'),
      },
    ]);

    const res = await controller.findForEntity('note', 'abc', user);

    expect(res.data[0]!.actorId).toBeNull();
    expect(res.data[0]!.entityType).toBeNull();
  });
});
