import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { QuickSharePage } from './page';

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

describe('QuickSharePage', () => {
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
    renderWithProviders(<QuickSharePage />, { initialRoute: '/lab/quickshare' });

    await waitFor(() => {
      const matches = screen.getAllByText(/quickshare/i);
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays the list of shares', async () => {
    renderWithProviders(<QuickSharePage />, { initialRoute: '/lab/quickshare' });

    await waitFor(() => {
      expect(screen.getByText(/Code snippet/i)).toBeInTheDocument();
    });
  });

  it('displays an empty state when there are no shares', async () => {
    const { http, HttpResponse } = await import('msw');
    const { server } = await import('@/test/mocks/server');

    server.use(
      http.get('/api/v1/quickshare', () => {
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );

    renderWithProviders(<QuickSharePage />, { initialRoute: '/lab/quickshare' });

    await waitFor(() => {
      expect(screen.getByText(/aucun/i)).toBeInTheDocument();
    });
  });
});
