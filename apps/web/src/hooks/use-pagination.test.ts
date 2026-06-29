import { act, renderHook } from '@testing-library/react';

import { usePagination } from './use-pagination';

function createItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: i + 1 }));
}

describe('usePagination', () => {
  it('returns all items when less than page size', () => {
    const items = createItems(10);
    const { result } = renderHook(() => usePagination({ items }));

    expect(result.current.paginatedItems).toHaveLength(10);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.shouldShowPagination).toBe(false);
  });

  it('paginates items at 50 per page', () => {
    const items = createItems(120);
    const { result } = renderHook(() => usePagination({ items }));

    expect(result.current.paginatedItems).toHaveLength(50);
    expect(result.current.totalPages).toBe(3);
    expect(result.current.pageSize).toBe(50);
    expect(result.current.shouldShowPagination).toBe(true);
  });

  it('navigates to page 2', () => {
    const items = createItems(120);
    const { result } = renderHook(() => usePagination({ items }));

    act(() => {
      result.current.setCurrentPage(2);
    });

    expect(result.current.currentPage).toBe(2);
    expect(result.current.paginatedItems[0]!.id).toBe(51);
    expect(result.current.paginatedItems).toHaveLength(50);
  });

  it('returns remaining items on last page', () => {
    const items = createItems(75);
    const { result } = renderHook(() => usePagination({ items }));

    act(() => {
      result.current.setCurrentPage(2);
    });

    expect(result.current.paginatedItems).toHaveLength(25);
  });

  it('starts at initialPage', () => {
    const items = createItems(120);
    const { result } = renderHook(() => usePagination({ items, initialPage: 2 }));

    expect(result.current.currentPage).toBe(2);
    expect(result.current.paginatedItems[0]!.id).toBe(51);
  });

  it('resets to page 1 when resetDeps change', () => {
    const items = createItems(120);
    let filter = 'a';

    const { result, rerender } = renderHook(() => usePagination({ items, resetDeps: [filter] }));

    act(() => {
      result.current.setCurrentPage(3);
    });
    expect(result.current.currentPage).toBe(3);

    filter = 'b';
    rerender();

    expect(result.current.currentPage).toBe(1);
  });

  it('handles empty items', () => {
    const { result } = renderHook(() => usePagination({ items: [] }));

    expect(result.current.paginatedItems).toHaveLength(0);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.shouldShowPagination).toBe(false);
  });

  it('handles exactly 50 items (no pagination needed)', () => {
    const items = createItems(50);
    const { result } = renderHook(() => usePagination({ items }));

    expect(result.current.shouldShowPagination).toBe(false);
    expect(result.current.totalPages).toBe(1);
  });

  it('handles 51 items (pagination triggers)', () => {
    const items = createItems(51);
    const { result } = renderHook(() => usePagination({ items }));

    expect(result.current.shouldShowPagination).toBe(true);
    expect(result.current.totalPages).toBe(2);
  });
});
