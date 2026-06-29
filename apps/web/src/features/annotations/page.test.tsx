import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders } from '@/test/test-utils';

import { AnnotationsPage } from './page';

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

describe('AnnotationsPage', () => {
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
    const { container } = renderWithProviders(<AnnotationsPage />, {
      initialRoute: '/lab/annotations',
    });
    expect(container.firstChild).not.toBeNull();
  });
});
