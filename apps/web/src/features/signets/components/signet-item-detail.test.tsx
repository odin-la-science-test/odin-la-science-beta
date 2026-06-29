import { renderWithProviders, screen, userEvent } from '@/test/test-utils';

import type { SignetItem } from '../types';
import { SignetItemDetailPanel } from './signet-item-detail';

const removeMutate = vi.fn();
vi.mock('../hooks', () => ({
  useRemoveItem: () => ({ mutate: removeMutate, isPending: false }),
}));

// Mock the registry barrel too (mirrors signets/page.test.tsx): without it the
// real barrel eagerly loads every module definition — including this feature's
// registerSignetProvider — which our partial ../hooks mock would crash.
vi.mock('@/lib/module-registry', () => ({
  registry: {
    getById: vi.fn(),
    getAll: vi.fn(() => []),
    getByRoute: vi.fn(),
    getBySegment: vi.fn(),
    getSections: vi.fn(() => []),
    getSearchProviders: vi.fn(() => []),
    getSettings: vi.fn(() => []),
  },
}));

// Full registry shape — other modules (create-crud-hooks activity log, detail
// entity actions) call registry.getById at import time, so a partial mock crashes.
vi.mock('@/lib/module-registry/registry', () => ({
  registry: {
    getById: vi.fn(),
    getAll: vi.fn(() => []),
    getByRoute: vi.fn(),
    getBySegment: vi.fn(),
    getSections: vi.fn(() => []),
    getSearchProviders: vi.fn(() => []),
    getSettings: vi.fn(() => []),
    getByEntitySlug: (slug: string) =>
      slug === 'notebook'
        ? { translationKey: 'notebook.title', route: { path: 'lab/notebook' } }
        : undefined,
  },
}));

const item: SignetItem = {
  id: 9,
  signetId: 3,
  entityType: 'notebook',
  entityId: 42,
  addedAt: '2026-06-13T00:00:00.000Z',
};

describe('SignetItemDetailPanel', () => {
  beforeEach(() => {
    removeMutate.mockReset();
  });

  it('resolves the morph ref to a module type label and a deep link', () => {
    renderWithProviders(<SignetItemDetailPanel item={item} onClose={vi.fn()} />);
    // Type label resolved via the registry (notebook.title → fr "Cahiers de labo");
    // rendered both as the panel subtitle and the type badge.
    expect(screen.getAllByText('Cahiers de labo').length).toBeGreaterThan(0);
    // The reference deep-links to the target entity.
    const link = screen.getByRole('link', { name: '#42' });
    expect(link).toHaveAttribute('href', expect.stringContaining('/lab/notebook'));
  });

  it('removes the item with the signet + item ids', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SignetItemDetailPanel item={item} onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /supprimer/i }));

    expect(removeMutate).toHaveBeenCalledWith(
      { collectionId: 3, itemId: 9 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });
});
