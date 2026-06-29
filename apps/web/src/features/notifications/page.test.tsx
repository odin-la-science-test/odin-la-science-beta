import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { NotificationsPage } from './page';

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

describe('NotificationsPage', () => {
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
    renderWithProviders(<NotificationsPage />, { initialRoute: '/lab/notifications' });

    await waitFor(() => {
      expect(screen.getByText(/notifications/i)).toBeInTheDocument();
    });
  });

  it('displays the list of notifications', async () => {
    renderWithProviders(<NotificationsPage />, { initialRoute: '/lab/notifications' });

    await waitFor(() => {
      // "Contact ajouté" may appear multiple times (type badge + title)
      const contactAdded = screen.getAllByText(/Contact ajouté/i);
      expect(contactAdded.length).toBeGreaterThanOrEqual(1);
      const miseAJour = screen.getAllByText(/Mise à jour/i);
      expect(miseAJour.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays an empty state when there are no notifications', async () => {
    const { http, HttpResponse } = await import('msw');
    const { server } = await import('@/test/mocks/server');

    server.use(
      http.get('/api/v1/notifications', () => {
        return HttpResponse.json({
          data: [],
          meta: { totalElements: 0, page: 0, size: 10, totalPages: 0 },
          links: { self: '?page=0&size=10', next: null, prev: null },
        });
      }),
    );

    renderWithProviders(<NotificationsPage />, { initialRoute: '/lab/notifications' });

    await waitFor(() => {
      expect(screen.getByText(/aucune notification/i)).toBeInTheDocument();
    });
  });
});
