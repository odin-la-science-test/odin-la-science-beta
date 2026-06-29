import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { ContactsPage } from './page';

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

describe('ContactsPage', () => {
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
    renderWithProviders(<ContactsPage />, { initialRoute: '/lab/contacts' });

    await waitFor(() => {
      expect(screen.getByText(/contacts/i)).toBeInTheDocument();
    });
  });

  it('displays the list of contacts', async () => {
    renderWithProviders(<ContactsPage />, { initialRoute: '/lab/contacts' });

    await waitFor(() => {
      expect(screen.getByText('Alice Dupont')).toBeInTheDocument();
      expect(screen.getByText('Bob Martin')).toBeInTheDocument();
    });
  });

  it('displays the contact organisations', async () => {
    renderWithProviders(<ContactsPage />, { initialRoute: '/lab/contacts' });

    await waitFor(() => {
      expect(screen.getByText('CNRS')).toBeInTheDocument();
      expect(screen.getByText('INSERM')).toBeInTheDocument();
    });
  });

  it('displays an empty state when there are no contacts', async () => {
    const { http, HttpResponse } = await import('msw');
    const { server } = await import('@/test/mocks/server');

    server.use(
      http.get('/api/v1/contacts', () => {
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );

    renderWithProviders(<ContactsPage />, { initialRoute: '/lab/contacts' });

    await waitFor(() => {
      expect(screen.getByText(/aucun contact/i)).toBeInTheDocument();
    });
  });
});
