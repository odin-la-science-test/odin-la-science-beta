import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CollectionView } from './collection-view';
import { getViewEntry, getViewRenderer, registeredViews, registerView } from './registry';
import { TableView } from './table-view';
import type { ViewRenderer, ViewRendererProps } from './types';

// AgDR-0207 trip-wire (a): the view registry is OPEN — a module-specific custom
// view registers a string-keyed renderer and the dispatcher resolves it.

interface Row {
  id: number;
}

const noopProps: ViewRendererProps<Row> = {
  data: [],
  columns: [],
  sort: { key: '', direction: 'asc' },
  onSort: () => {},
  onSelect: () => {},
  isSelectionMode: false,
  selectedIds: new Set(),
  onToggleSelection: () => {},
  isMaxSelectionReached: false,
};

describe('view registry', () => {
  it('pre-registers the 6 standard catalogue views with labels', () => {
    for (const id of ['table', 'cards', 'kanban', 'gantt', 'timeline', 'calendar']) {
      expect(registeredViews()).toContain(id);
      expect(getViewEntry(id)?.labelKey).toMatch(/^common\.view/);
    }
  });

  it('registerView adds a custom view id resolvable via getViewRenderer/getViewEntry', () => {
    const CustomRenderer: ViewRenderer<Row> = () => <div data-testid="custom" />;
    registerView('test-custom', {
      renderer: CustomRenderer as ViewRenderer,
      labelKey: 'test.custom',
      fallbackLabel: 'Custom',
      icon: 'sparkles',
    });

    expect(registeredViews()).toContain('test-custom');
    expect(getViewRenderer('test-custom')).toBe(CustomRenderer);
    expect(getViewEntry('test-custom')).toMatchObject({
      labelKey: 'test.custom',
      fallbackLabel: 'Custom',
      icon: 'sparkles',
    });
  });

  it('falls back to the table renderer for an unregistered id', () => {
    expect(getViewRenderer('does-not-exist')).toBe(TableView);
    expect(getViewEntry('does-not-exist')).toBeUndefined();
  });
});

describe('CollectionView dispatcher', () => {
  it('resolves and renders a registered custom view id', () => {
    const CustomRenderer: ViewRenderer<Row> = () => <div data-testid="dispatched-custom" />;
    registerView('dispatch-custom', {
      renderer: CustomRenderer as ViewRenderer,
      labelKey: 'x',
      fallbackLabel: 'X',
    });

    render(<CollectionView<Row> view="dispatch-custom" {...noopProps} />);

    expect(screen.getByTestId('dispatched-custom')).toBeInTheDocument();
  });

  it('falls back to the table renderer for an unregistered id', () => {
    render(<CollectionView<Row> view="nope" {...noopProps} />);

    // TableView renders without throwing; the custom sentinel must be absent.
    expect(screen.queryByTestId('dispatched-custom')).not.toBeInTheDocument();
  });
});
