import type { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toast } from '@/hooks/use-toast';
import { StaleCommandError } from '@/lib/history/replay-guard';
import type { HistoryCommand } from '@/lib/history/types';

import { setHistoryQueryClient, useHistoryStore } from './history-store';

// AgDR-0197: the history store is the single client-side command log. Resolver +
// replay-guard are mocked so the tests exercise the store's own logic (append,
// redo-branch discard, bounded cap, pointer movement, the tier-B replay guard)
// without any real HTTP. vi.mock is hoisted above the imports by Vitest.
const { resolveExecute, resolveUndo, assertReplaySafeMock } = vi.hoisted(() => ({
  resolveExecute: vi.fn(),
  resolveUndo: vi.fn(),
  assertReplaySafeMock: vi.fn(),
}));

vi.mock('@/lib/history/command-resolver', () => ({
  resolveCommand: () => ({ execute: resolveExecute, undo: resolveUndo }),
}));
vi.mock('@/lib/history/replay-guard', () => ({
  assertReplaySafe: assertReplaySafeMock,
  StaleCommandError: class StaleCommandError extends Error {},
}));
vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn() }));
vi.mock('@/i18n', () => ({ default: { t: (key: string) => key } }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));

function cmd(id: number, overrides: Partial<HistoryCommand> = {}): HistoryCommand {
  return {
    id,
    labelKey: 'history.notes.update',
    timestamp: id,
    descriptor: {
      actionType: 'UPDATE',
      scope: 'notes',
      entityId: id,
      previousData: { v: 0 },
      newData: { v: 1 },
    },
    ...overrides,
  };
}

const SCOPE = 'notes';
const store = () => useHistoryStore.getState();

beforeEach(() => {
  // resolveCommand is mocked, so the client is never used — a bare stub suffices.
  setHistoryQueryClient(Object.create(null) as QueryClient);
  useHistoryStore.setState({ scopes: {} });
  resolveExecute.mockResolvedValue(undefined);
  resolveUndo.mockResolvedValue(undefined);
  assertReplaySafeMock.mockResolvedValue(undefined);
  vi.mocked(toast).mockClear();
});

describe('history-store / record (tier A)', () => {
  it('appends a command and points at it', () => {
    store().record(SCOPE, cmd(1));
    const s = store().getScope(SCOPE);
    expect(s.entries.map((e) => e.id)).toEqual([1]);
    expect(s.pointer).toBe(0);
    expect(store().canUndo(SCOPE)).toBe(true);
    expect(store().canRedo(SCOPE)).toBe(false);
  });

  it('discards the redo branch when a new action follows an undo', async () => {
    store().record(SCOPE, cmd(1));
    store().record(SCOPE, cmd(2));
    await store().undo(SCOPE); // pointer 1 -> 0, entry 2 now "undone"
    store().record(SCOPE, cmd(3)); // must drop entry 2 (the redo branch)
    const s = store().getScope(SCOPE);
    expect(s.entries.map((e) => e.id)).toEqual([1, 3]);
    expect(s.pointer).toBe(1);
  });

  it('bounds the log to 100 entries, dropping the oldest', () => {
    for (let i = 1; i <= 105; i++) store().record(SCOPE, cmd(i));
    const s = store().getScope(SCOPE);
    expect(s.entries).toHaveLength(100);
    expect(s.entries[0]!.id).toBe(6); // 1..5 dropped
    expect(s.pointer).toBe(99);
  });
});

describe('history-store / undo · redo · jumpTo', () => {
  it('undo reverses the current command and moves the pointer back', async () => {
    store().record(SCOPE, cmd(1));
    await store().undo(SCOPE);
    expect(resolveUndo).toHaveBeenCalledTimes(1);
    expect(store().getScope(SCOPE).pointer).toBe(-1);
    expect(store().canUndo(SCOPE)).toBe(false);
    expect(store().canRedo(SCOPE)).toBe(true);
  });

  it('redo re-applies the next command and moves the pointer forward', async () => {
    store().record(SCOPE, cmd(1));
    await store().undo(SCOPE);
    await store().redo(SCOPE);
    expect(resolveExecute).toHaveBeenCalledTimes(1);
    expect(store().getScope(SCOPE).pointer).toBe(0);
  });

  it('jumpTo walks multiple steps back to the target entry', async () => {
    store().record(SCOPE, cmd(1));
    store().record(SCOPE, cmd(2));
    store().record(SCOPE, cmd(3)); // pointer 2
    await store().jumpTo(SCOPE, 1); // back to entry id 1 (index 0)
    expect(resolveUndo).toHaveBeenCalledTimes(2);
    expect(store().getScope(SCOPE).pointer).toBe(0);
  });

  it('clearScope drops the whole scope (client-side, no server call)', () => {
    store().record(SCOPE, cmd(1));
    store().clearScope(SCOPE);
    expect(store().getScope(SCOPE).entries).toHaveLength(0);
  });
});

describe('history-store / tier-B replay guard', () => {
  it('refuses a stale persisted command: marks it view-only, pointer unchanged', async () => {
    useHistoryStore.setState({
      scopes: { [SCOPE]: { entries: [cmd(1, { persisted: true })], pointer: 0 } },
    });
    assertReplaySafeMock.mockRejectedValueOnce(new StaleCommandError());

    await store().undo(SCOPE);

    const s = store().getScope(SCOPE);
    expect(s.pointer).toBe(0); // not moved
    expect(s.entries[0]!.stale).toBe(true);
    expect(resolveUndo).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'history.stale' }));
  });

  it('replays a persisted command when the guard passes and clears its persisted flag', async () => {
    useHistoryStore.setState({
      scopes: { [SCOPE]: { entries: [cmd(1, { persisted: true })], pointer: 0 } },
    });

    await store().undo(SCOPE);

    expect(assertReplaySafeMock).toHaveBeenCalledWith(
      expect.objectContaining({ entityId: 1 }),
      'undo',
    );
    expect(resolveUndo).toHaveBeenCalledTimes(1);
    expect(store().getScope(SCOPE).entries[0]!.persisted).toBe(false);
    expect(store().getScope(SCOPE).pointer).toBe(-1);
  });

  it('does not guard fresh in-session commands', async () => {
    store().record(SCOPE, cmd(1)); // not persisted
    await store().undo(SCOPE);
    expect(assertReplaySafeMock).not.toHaveBeenCalled();
    expect(resolveUndo).toHaveBeenCalledTimes(1);
  });
});
