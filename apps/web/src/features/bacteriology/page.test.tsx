import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { BacteriologyPage } from './page';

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

describe('BacteriologyPage', () => {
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
    renderWithProviders(<BacteriologyPage />, { initialRoute: '/atlas/bacteriology' });

    await waitFor(() => {
      expect(screen.getByText(/bactériologie/i)).toBeInTheDocument();
    });
  });

  it('displays the list of bacteria', async () => {
    renderWithProviders(<BacteriologyPage />, { initialRoute: '/atlas/bacteriology' });

    await waitFor(() => {
      expect(screen.getByText(/Staphylococcus aureus/i)).toBeInTheDocument();
      expect(screen.getByText(/Escherichia coli/i)).toBeInTheDocument();
    });
  });

  it('displays gram information', async () => {
    renderWithProviders(<BacteriologyPage />, { initialRoute: '/atlas/bacteriology' });

    await waitFor(() => {
      expect(screen.getByText(/Staphylococcus aureus/i)).toBeInTheDocument();
    });

    // Gram badges are displayed with "Gram +" and "Gram -" (fr i18n labels)
    const gramPlus = screen.getAllByText(/Gram \+/i);
    expect(gramPlus.length).toBeGreaterThanOrEqual(1);
  });

  it('displays an empty state when there are no bacteria', async () => {
    const { http, HttpResponse } = await import('msw');
    const { server } = await import('@/test/mocks/server');

    server.use(
      http.get('/api/v1/bacteria', () => {
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );

    renderWithProviders(<BacteriologyPage />, { initialRoute: '/atlas/bacteriology' });

    await waitFor(() => {
      expect(screen.getByText(/aucun/i)).toBeInTheDocument();
    });
  });
});
