import type { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CrudModuleApi } from '@/api/module-api-factory';

import { resolveCommand } from './command-resolver';
import { registerModuleCommandPort } from './module-command-registry';
import type { ActionDescriptor } from './types';

// AgDR-0197 / AgDR-0231: the resolver replays through the module's registered
// orval api (the single source of REST paths), NOT a hand-built URL. These tests
// register a fake port and assert each action maps to the right api method +
// cache invalidation, and that a missing port throws (→ store toast, not silence).

const SCOPE = 'demo';
const QUERY_KEY_ROOT = 'demo-items';

const api = {
  getById: vi.fn((id: number) => Promise.resolve({ data: { id } })),
  update: vi.fn((id: number, data: unknown) => Promise.resolve({ data: { id, data } })),
  delete: vi.fn((_id: number) => Promise.resolve({ data: undefined })),
  restore: vi.fn((id: number) => Promise.resolve({ data: { id } })),
};

const invalidateQueries = vi.fn(() => Promise.resolve());
const queryClient = { invalidateQueries } as unknown as QueryClient;

function descriptor(overrides: Partial<ActionDescriptor>): ActionDescriptor {
  return { actionType: 'DELETE', scope: SCOPE, entityId: 7, ...overrides };
}

beforeEach(() => {
  vi.clearAllMocks();
  const port = api as unknown as CrudModuleApi<{ id: number }, unknown, unknown>;
  registerModuleCommandPort(SCOPE, port, QUERY_KEY_ROOT);
});

describe('resolveCommand', () => {
  it('DELETE: undo restores, redo soft-deletes — both invalidate the module queries', async () => {
    const { execute, undo } = resolveCommand(descriptor({ actionType: 'DELETE' }), queryClient);

    await undo();
    expect(api.restore).toHaveBeenCalledWith(7);

    await execute();
    expect(api.delete).toHaveBeenCalledWith(7);

    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: [QUERY_KEY_ROOT] });
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
  });

  it('CREATE: undo soft-deletes, redo restores', async () => {
    const { execute, undo } = resolveCommand(descriptor({ actionType: 'CREATE' }), queryClient);
    await undo();
    expect(api.delete).toHaveBeenCalledWith(7);
    await execute();
    expect(api.restore).toHaveBeenCalledWith(7);
  });

  it('UPDATE: undo applies previousData, redo applies newData', async () => {
    const prev = { name: 'before' };
    const next = { name: 'after' };
    const { execute, undo } = resolveCommand(
      descriptor({ actionType: 'UPDATE', previousData: prev, newData: next }),
      queryClient,
    );
    await undo();
    expect(api.update).toHaveBeenCalledWith(7, prev);
    await execute();
    expect(api.update).toHaveBeenCalledWith(7, next);
  });

  it('throws (no silent no-op) when no command port is registered for the scope', () => {
    expect(() => resolveCommand(descriptor({ scope: 'never-registered' }), queryClient)).toThrow(
      /no command port/i,
    );
  });
});
