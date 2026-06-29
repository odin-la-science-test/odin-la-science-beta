import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { MycologyPage } from './page';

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

describe('MycologyPage', () => {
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
    renderWithProviders(<MycologyPage />, { initialRoute: '/atlas/mycology' });

    await waitFor(() => {
      expect(screen.getByText(/mycologie/i)).toBeInTheDocument();
    });
  });

  it('displays the list of fungi', async () => {
    renderWithProviders(<MycologyPage />, { initialRoute: '/atlas/mycology' });

    await waitFor(() => {
      expect(screen.getByText(/Aspergillus niger/i)).toBeInTheDocument();
      expect(screen.getByText(/Candida albicans/i)).toBeInTheDocument();
    });
  });

  it('displays an empty state when there are no fungi', async () => {
    const { http, HttpResponse } = await import('msw');
    const { server } = await import('@/test/mocks/server');

    server.use(
      http.get('/api/v1/fungi', () => {
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );

    renderWithProviders(<MycologyPage />, { initialRoute: '/atlas/mycology' });

    await waitFor(() => {
      expect(screen.getByText(/aucun/i)).toBeInTheDocument();
    });
  });
});
