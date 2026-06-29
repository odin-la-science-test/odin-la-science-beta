import { act, renderHook } from '@testing-library/react';

import { useSelection } from './use-selection';

interface TestItem {
  id: number;
  name: string;
}

const items: TestItem[] = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Charlie' },
  { id: 4, name: 'David' },
  { id: 5, name: 'Eve' },
];

describe('useSelection', () => {
  it('starts with empty selection', () => {
    const { result } = renderHook(() => useSelection(items));
    expect(result.current.selectionCount).toBe(0);
    expect(result.current.isSelectionMode).toBe(false);
  });

  it('toggles selection mode', () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.enterSelectionMode());
    expect(result.current.isSelectionMode).toBe(true);

    act(() => result.current.exitSelectionMode());
    expect(result.current.isSelectionMode).toBe(false);
    expect(result.current.selectionCount).toBe(0);
  });

  it('selects and deselects items', () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.select(items[0]!));
    expect(result.current.selectionCount).toBe(1);
    expect(result.current.isSelected(1)).toBe(true);

    act(() => result.current.deselect(1));
    expect(result.current.selectionCount).toBe(0);
    expect(result.current.isSelected(1)).toBe(false);
  });

  it('toggles item selection', () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.toggleSelection(items[0]!));
    expect(result.current.isSelected(1)).toBe(true);

    act(() => result.current.toggleSelection(items[0]!));
    expect(result.current.isSelected(1)).toBe(false);
  });

  it('enforces max selection', () => {
    const onMaxReached = vi.fn();
    const { result } = renderHook(() => useSelection(items, { maxSelection: 2, onMaxReached }));

    act(() => result.current.select(items[0]!));
    act(() => result.current.select(items[1]!));
    act(() => result.current.toggleSelection(items[2]!));

    expect(result.current.selectionCount).toBe(2);
    expect(result.current.isMaxReached).toBe(true);
    expect(onMaxReached).toHaveBeenCalledTimes(1);
  });

  it('selectAll respects max selection', () => {
    const { result } = renderHook(() => useSelection(items, { maxSelection: 3 }));

    act(() => result.current.selectAll(items));

    expect(result.current.selectionCount).toBe(3);
    // AgDR-LOCAL-0025 implicit model: selecting any item enters selection mode.
    expect(result.current.isSelectionMode).toBe(true);
  });

  it('clearSelection removes all and exits mode (AgDR-LOCAL-0025 implicit model)', () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.enterSelectionMode());
    act(() => result.current.select(items[0]!));
    act(() => result.current.select(items[1]!));
    act(() => result.current.clearSelection());

    expect(result.current.selectionCount).toBe(0);
    // Implicit model: clearing everything exits selection mode (count > 0 == mode).
    expect(result.current.isSelectionMode).toBe(false);
  });

  it('selectedItems returns full objects', () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.select(items[0]!));
    act(() => result.current.select(items[2]!));

    expect(result.current.selectedItems).toEqual([items[0]!, items[2]!]);
  });

  it('calls onSelectionChange callback', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useSelection(items, { onSelectionChange: onChange }));

    act(() => result.current.select(items[0]!));

    expect(onChange).toHaveBeenCalledWith(new Set([1]));
  });

  it('toggleSelectionMode clears selection when exiting', () => {
    const { result } = renderHook(() => useSelection(items));

    act(() => result.current.enterSelectionMode());
    act(() => result.current.select(items[0]!));
    act(() => result.current.toggleSelectionMode());

    expect(result.current.selectionCount).toBe(0);
    expect(result.current.isSelectionMode).toBe(false);
  });
});
