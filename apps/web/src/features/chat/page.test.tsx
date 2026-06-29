import { useAuthStore } from '@/stores/auth-store';
import { renderWithProviders } from '@/test/test-utils';

import { ChatPage } from './page';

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

// Chat requires WebSockets — mock all network hooks
vi.mock('./hooks', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- vitest importOriginal needs the full module type via import(); no `import type` equivalent for a whole-module type
  const actual = await importOriginal<typeof import('./hooks')>();
  return {
    ...actual,
    useConversations: vi.fn(() => ({ data: [], isLoading: false })),
    useMessages: vi.fn(() => ({ data: [], isLoading: false })),
    useUnreadCount: vi.fn(() => ({ data: 0 })),
    useBlockedUsers: vi.fn(() => ({ data: [], isLoading: false })),
  };
});

describe('ChatPage', () => {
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
    const { container } = renderWithProviders(<ChatPage />, { initialRoute: '/lab/chat' });
    expect(container.firstChild).not.toBeNull();
  });
});
