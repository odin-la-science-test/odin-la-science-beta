import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders } from '@/test/test-utils';

import { SuppliersPage } from './page';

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

describe('SuppliersPage', () => {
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

  it('renders without error', () => {
    const { container } = renderWithProviders(<SuppliersPage />, {
      initialRoute: '/lab/suppliers',
    });
    expect(container.firstChild).not.toBeNull();
  });
});
