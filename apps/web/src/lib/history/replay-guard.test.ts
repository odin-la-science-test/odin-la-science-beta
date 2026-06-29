import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActionDescriptor } from './types';

// AgDR-0197 §3.B/§4: the tier-B replay guard. The guard fetches the "current
// server state" through the module's registered command port (AgDR-0231 — the
// orval api is the single source of REST paths), so the port's getById is mocked
// to control what the guard compares against the command's expected payload.
const { getById } = vi.hoisted(() => ({ getById: vi.fn() }));
vi.mock('./module-command-registry', () => ({
  getModuleCommandPort: (scope: string) =>
    scope === 'orphan' ? undefined : { api: { getById }, queryKeyRoot: 'notes' },
}));

import { assertReplaySafe, StaleCommandError } from './replay-guard';

function update(overrides: Partial<ActionDescriptor> = {}): ActionDescriptor {
  return {
    actionType: 'UPDATE',
    scope: 'notes',
    entityId: 1,
    previousData: { v: 0 },
    newData: { v: 1 },
    ...overrides,
  };
}

beforeEach(() => {
  getById.mockReset();
});

describe('assertReplaySafe', () => {
  it('allows undo when the entity is still in its newData state', async () => {
    getById.mockResolvedValue({ data: { v: 1, updatedAt: 'whenever' } });
    await expect(assertReplaySafe(update(), 'undo')).resolves.toBeUndefined();
  });

  it('rejects undo when the entity drifted away from newData', async () => {
    getById.mockResolvedValue({ data: { v: 2 } }); // someone else changed it
    await expect(assertReplaySafe(update(), 'undo')).rejects.toBeInstanceOf(StaleCommandError);
  });

  it('allows redo when the entity is still in its previousData state', async () => {
    getById.mockResolvedValue({ data: { v: 0 } });
    await expect(assertReplaySafe(update(), 'redo')).resolves.toBeUndefined();
  });

  it('ignores volatile fields (updatedAt) when matching', async () => {
    getById.mockResolvedValue({ data: { v: 1, updatedAt: 'newer' } });
    await expect(
      assertReplaySafe(update({ newData: { v: 1, updatedAt: 'older' } }), 'undo'),
    ).resolves.toBeUndefined();
  });

  it('treats an unreachable / deleted entity as stale', async () => {
    getById.mockRejectedValue(new Error('404'));
    await expect(assertReplaySafe(update(), 'undo')).rejects.toBeInstanceOf(StaleCommandError);
  });

  it('treats a scope with no registered command port as stale (cannot verify)', async () => {
    await expect(assertReplaySafe(update({ scope: 'orphan' }), 'undo')).rejects.toBeInstanceOf(
      StaleCommandError,
    );
    expect(getById).not.toHaveBeenCalled();
  });

  it('does not guard non-UPDATE commands (CREATE/DELETE are id-based)', async () => {
    await expect(
      assertReplaySafe(update({ actionType: 'DELETE', newData: undefined }), 'undo'),
    ).resolves.toBeUndefined();
    expect(getById).not.toHaveBeenCalled();
  });
});
