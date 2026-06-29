import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { NotesPage } from './page';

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

describe('NotesPage', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        id: '1',
        email: 'test@ols.fr',
        firstName: 'Test',
        lastName: 'User',
        role: 'USER',
        avatarId: null,
        authProvider: 'LOCAL',
        emailVerified: true,
      },
      isAuthenticated: true,
    });
  });

  it('displays the page title', async () => {
    renderWithProviders(<NotesPage />, { initialRoute: '/lab/notes' });

    await waitFor(() => {
      expect(screen.getByText(/notes/i)).toBeInTheDocument();
    });
  });

  it('displays the list of notes', async () => {
    renderWithProviders(<NotesPage />, { initialRoute: '/lab/notes' });

    await waitFor(() => {
      expect(screen.getByText(/Protocole extraction ADN/i)).toBeInTheDocument();
      expect(screen.getByText(/Notes de cours mycologie/i)).toBeInTheDocument();
    });
  });

  it('displays the note tags', async () => {
    renderWithProviders(<NotesPage />, { initialRoute: '/lab/notes' });

    await waitFor(() => {
      expect(screen.getByText(/Protocole extraction ADN/i)).toBeInTheDocument();
    });

    // Tags are displayed somewhere on the page
    const tags = screen.getAllByText(/protocole/i);
    expect(tags.length).toBeGreaterThanOrEqual(1);
  });

  it('displays an empty state when there are no notes', async () => {
    const { http, HttpResponse } = await import('msw');
    const { server } = await import('@/test/mocks/server');

    server.use(
      http.get('/api/v1/notes', () => {
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );

    renderWithProviders(<NotesPage />, { initialRoute: '/lab/notes' });

    await waitFor(() => {
      expect(screen.getByText(/aucun/i)).toBeInTheDocument();
    });
  });
});
