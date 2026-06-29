import { describe, expect, it, vi } from 'vitest';

import type { CollectionMember } from '@/features/collections';
import { renderWithProviders, screen, userEvent } from '@/test/test-utils';

import { CollectionMembersSection } from './collection-members-section';

// ─── Hook mocks (the section is a pure consumer of the collections feature) ───

const { addMutate, removeMutate, membersState, searchState } = vi.hoisted(() => ({
  addMutate: vi.fn(),
  removeMutate: vi.fn(),
  membersState: { data: [] as unknown[], isLoading: false },
  searchState: { data: [] as unknown[] },
}));

vi.mock('@/features/collections', () => ({
  useCollectionMembers: () => membersState,
  useAddMember: () => ({ mutate: addMutate, isPending: false }),
  useRemoveMember: () => ({ mutate: removeMutate, isPending: false }),
}));

vi.mock('@/hooks/use-search-users', () => ({
  useSearchUsers: () => searchState,
}));

vi.mock('@/hooks/use-toast', () => ({
  toast: vi.fn(),
}));

function makeMember(overrides: Partial<CollectionMember> = {}): CollectionMember {
  return {
    id: 1,
    collectionId: 42,
    userId: 7,
    role: 'VIEWER',
    createdAt: '2026-06-12T00:00:00.000Z',
    ...overrides,
  };
}

describe('CollectionMembersSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    membersState.data = [];
    membersState.isLoading = false;
    searchState.data = [];
  });

  it('shows the empty state when the collection has no members', () => {
    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    expect(screen.getByText("Aucun membre pour l'instant")).toBeInTheDocument();
  });

  it('lists the current members with their role', () => {
    membersState.data = [
      makeMember({ id: 1, userId: 7, role: 'VIEWER' }),
      makeMember({ id: 2, userId: 9, role: 'EDITOR' }),
    ];

    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Utilisateur #7').closest('li')).toHaveTextContent('Lecteur');
    expect(screen.getByText('Utilisateur #9').closest('li')).toHaveTextContent('Editeur');
  });

  it('removes a member via the per-row button', async () => {
    membersState.data = [makeMember({ id: 1, userId: 7, role: 'VIEWER' })];
    const user = userEvent.setup();

    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    await user.click(screen.getByRole('button', { name: 'Retirer le membre' }));

    expect(removeMutate).toHaveBeenCalledWith({ collectionId: 42, userId: 7 }, expect.anything());
  });

  it('adds a searched user with the default VIEWER role', async () => {
    searchState.data = [
      { id: 12, email: 'marie@lab.fr', firstName: 'Marie', lastName: 'Curie', avatarId: null },
    ];
    const user = userEvent.setup();

    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    await user.type(screen.getByPlaceholderText('Rechercher un utilisateur...'), 'mar');
    await user.click(screen.getByRole('button', { name: /Marie Curie/ }));
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(addMutate).toHaveBeenCalledWith(
      { collectionId: 42, data: { userId: 12, role: 'VIEWER' } },
      expect.anything(),
    );
  });

  it('adds with the EDITOR role when picked', async () => {
    searchState.data = [
      { id: 12, email: 'marie@lab.fr', firstName: 'Marie', lastName: 'Curie', avatarId: null },
    ];
    const user = userEvent.setup();

    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    await user.type(screen.getByPlaceholderText('Rechercher un utilisateur...'), 'mar');
    await user.click(screen.getByRole('button', { name: /Marie Curie/ }));
    await user.click(screen.getByRole('button', { name: 'Editeur' }));
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    expect(addMutate).toHaveBeenCalledWith(
      { collectionId: 42, data: { userId: 12, role: 'EDITOR' } },
      expect.anything(),
    );
  });

  it('does not offer users that are already members', async () => {
    membersState.data = [makeMember({ id: 1, userId: 12, role: 'VIEWER' })];
    searchState.data = [
      { id: 12, email: 'marie@lab.fr', firstName: 'Marie', lastName: 'Curie', avatarId: null },
    ];
    const user = userEvent.setup();

    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    await user.type(screen.getByPlaceholderText('Rechercher un utilisateur...'), 'mar');

    expect(screen.queryByRole('button', { name: /Marie Curie/ })).not.toBeInTheDocument();
  });

  it('disables the add button until a user is selected', () => {
    renderWithProviders(<CollectionMembersSection collectionId={42} />);

    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled();
  });
});
