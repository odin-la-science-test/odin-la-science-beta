import { type KeyCombo, useKeybindingsStore } from './keybindings-store';
import { validatedMerge } from './persist-utils';

type KeybindingsState = ReturnType<typeof useKeybindingsStore.getState>;

// #107: keybindings now uses `merge: validatedMerge<KeybindingsState>()`. It runs
// AFTER `migrate` on rehydrate; these guard that it passes the (migrated) bindings
// array through without clobbering user `userCombo` overrides, and that a garbage
// blob is reset to defaults rather than corrupting the store.
describe('keybindings-store persist merge (#107)', () => {
  const merge = validatedMerge<KeybindingsState>();

  it('preserves a user combo override in the bindings array', () => {
    const current = useKeybindingsStore.getState();
    const override: KeyCombo = { key: 'k', ctrlKey: true, shiftKey: false, altKey: false };
    const customized = current.bindings.map((b, i) =>
      i === 0 ? { ...b, userCombo: override } : b,
    );

    const merged = merge({ bindings: customized, _lastModified: 123 }, current);

    expect(merged.bindings).toHaveLength(current.bindings.length);
    expect(merged.bindings[0]?.userCombo).toEqual(override);
    expect(merged._lastModified).toBe(123);
  });

  it('resets a non-object persisted blob to the current defaults', () => {
    const current = useKeybindingsStore.getState();

    expect(merge('corrupted', current)).toBe(current);
    expect(merge(null, current)).toBe(current);
  });

  it('keeps store actions intact (never overridden by persisted data)', () => {
    const current = useKeybindingsStore.getState();

    const merged = merge({ resetAll: 'not-a-function' }, current);

    expect(typeof merged.resetAll).toBe('function');
  });
});
