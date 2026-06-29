import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders, screen, waitFor } from '@/test/test-utils';

import { SettingsPage } from './page';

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

describe('SettingsPage', () => {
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
    renderWithProviders(<SettingsPage />, { initialRoute: '/settings' });

    await waitFor(() => {
      const matches = screen.getAllByText(/paramètres/i);
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays the main sections', async () => {
    renderWithProviders(<SettingsPage />, { initialRoute: '/settings' });

    await waitFor(() => {
      const apparence = screen.getAllByText(/apparence/i);
      expect(apparence.length).toBeGreaterThanOrEqual(1);
      const langue = screen.getAllByText(/langue/i);
      expect(langue.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays the density section', async () => {
    renderWithProviders(<SettingsPage />, { initialRoute: '/settings' });

    await waitFor(() => {
      const densite = screen.getAllByText(/densité/i);
      expect(densite.length).toBeGreaterThanOrEqual(1);
    });
  });
});
