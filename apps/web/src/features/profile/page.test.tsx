import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { ProfilePage } from './page';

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

const authenticatedUser = {
  id: '1',
  email: 'test@ols.fr',
  firstName: 'Test',
  lastName: 'User',
  role: 'USER' as const,
  avatarId: null,
  authProvider: 'LOCAL' as const,
  emailVerified: true,
};

describe('ProfilePage', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: authenticatedUser,
      isAuthenticated: true,
    });
  });

  it('displays the user information', async () => {
    renderWithProviders(<ProfilePage />, { initialRoute: '/profile' });

    await waitFor(() => {
      expect(screen.getAllByText(/compte/i).length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getByDisplayValue('Test')).toBeInTheDocument();
    expect(screen.getByDisplayValue('User')).toBeInTheDocument();
    expect(screen.getByDisplayValue('test@ols.fr')).toBeInTheDocument();
  });

  it('displays the identity, personal information and security sections', async () => {
    renderWithProviders(<ProfilePage />, { initialRoute: '/profile' });

    await waitFor(() => {
      // Labels appear in the TOC and in the sections
      const identite = screen.getAllByText(/identité/i);
      expect(identite.length).toBeGreaterThanOrEqual(1);
      const infos = screen.getAllByText(/informations personnelles/i);
      expect(infos.length).toBeGreaterThanOrEqual(1);
      const securite = screen.getAllByText(/sécurité/i);
      expect(securite.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays the email as read-only', async () => {
    renderWithProviders(<ProfilePage />, { initialRoute: '/profile' });

    await waitFor(() => {
      const emailInput = screen.getByDisplayValue('test@ols.fr');
      expect(emailInput).toBeDisabled();
    });
  });

  it('redirects guests to the home page', () => {
    useAuthStore.setState({
      user: { ...authenticatedUser, role: 'GUEST', email: 'guest_abc@ols.fr' },
      isAuthenticated: true,
    });

    renderWithProviders(<ProfilePage />, { initialRoute: '/profile' });

    expect(screen.queryByText(/compte/i)).not.toBeInTheDocument();
  });

  it('displays the active sessions section', async () => {
    renderWithProviders(<ProfilePage />, { initialRoute: '/profile' });

    await waitFor(() => {
      const sessions = screen.getAllByText(/sessions/i);
      expect(sessions.length).toBeGreaterThanOrEqual(1);
    });
  });
});
