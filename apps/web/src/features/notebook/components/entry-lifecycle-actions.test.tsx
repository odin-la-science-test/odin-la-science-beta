import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, userEvent } from '@/test/test-utils';

import type { NotebookEntry } from '../types';
import { EntryLifecycleActions } from './entry-lifecycle-actions';

const mutateAsync = vi.fn();

vi.mock('../hooks', () => ({
  useUpdateEntry: () => ({ mutateAsync, isPending: false }),
}));

// The component only reads id/notebookId/status/signedBy/counterSignedBy; the
// remaining required DTO fields are filled to keep the fixture type-complete.
function makeEntry(overrides: Partial<NotebookEntry> = {}): NotebookEntry {
  return {
    id: 10,
    notebookId: 1,
    title: 'Test entry',
    entryDate: '2026-06-13',
    template: 'BLANK',
    status: 'DRAFT',
    organizationId: 1,
    createdAt: '2026-06-13T00:00:00.000Z',
    updatedAt: '2026-06-13T00:00:00.000Z',
    signedBy: null,
    counterSignedBy: null,
    ...overrides,
  };
}

describe('EntryLifecycleActions', () => {
  beforeEach(() => {
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue(undefined);
    useAuthStore.setState({
      user: {
        id: '7',
        email: 'reviewer@ols.fr',
        firstName: 'Rev',
        lastName: 'Iewer',
        role: 'USER',
        avatarId: null,
        authProvider: 'LOCAL',
        emailVerified: true,
      },
      isAuthenticated: true,
    });
  });

  it('DRAFT offers submit-for-review and direct sign', () => {
    renderWithProviders(<EntryLifecycleActions entry={makeEntry({ status: 'DRAFT' })} />);
    expect(screen.getByRole('button', { name: /soumettre/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^signer$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /rouvrir/i })).not.toBeInTheDocument();
  });

  it('IN_REVIEW offers sign (approve) and reopen', () => {
    renderWithProviders(<EntryLifecycleActions entry={makeEntry({ status: 'IN_REVIEW' })} />);
    expect(screen.getByRole('button', { name: /^signer$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /rouvrir/i })).toBeInTheDocument();
  });

  it('submits the IN_REVIEW transition through the update mutation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EntryLifecycleActions entry={makeEntry({ status: 'DRAFT' })} />);

    await user.click(screen.getByRole('button', { name: /soumettre/i }));

    expect(mutateAsync).toHaveBeenCalledWith({ entryId: 10, data: { status: 'IN_REVIEW' } });
  });

  it('SIGNED by another user offers counter-sign (four-eyes)', () => {
    // signed by user 3, current user is 7 → may counter-sign.
    renderWithProviders(
      <EntryLifecycleActions
        entry={makeEntry({ status: 'SIGNED', signedBy: 3, counterSignedBy: null })}
      />,
    );
    expect(screen.getByRole('button', { name: /contre-signer/i })).toBeInTheDocument();
  });

  it('SIGNED by the current user hides counter-sign (cannot self-counter-sign)', () => {
    // signed by user 7 (the current user) → no counter-sign button, hint instead.
    renderWithProviders(
      <EntryLifecycleActions
        entry={makeEntry({ status: 'SIGNED', signedBy: 7, counterSignedBy: null })}
      />,
    );
    expect(screen.queryByRole('button', { name: /contre-signer/i })).not.toBeInTheDocument();
    expect(screen.getByText(/quatre yeux/i)).toBeInTheDocument();
  });

  it('fully counter-signed entry shows no actions', () => {
    const { container } = renderWithProviders(
      <EntryLifecycleActions
        entry={makeEntry({ status: 'SIGNED', signedBy: 3, counterSignedBy: 7 })}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
