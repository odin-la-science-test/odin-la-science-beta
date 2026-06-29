import { persistAuthState, useAuthStore, type User } from './auth-store';

describe('auth-store', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isAuthenticated: false });
  });

  it('initializes with an unauthenticated state', () => {
    const state = useAuthStore.getState();

    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('setAuth sets the user and flips isAuthenticated to true', () => {
    const user = {
      id: '1',
      email: 'test@ols.fr',
      firstName: 'Test',
      lastName: 'User',
      role: 'USER' as const,
    };

    useAuthStore.getState().setAuth(user);

    const state = useAuthStore.getState();
    expect(state.user).toEqual(user);
    expect(state.isAuthenticated).toBe(true);
  });

  it('logout resets the state', () => {
    useAuthStore.getState().setAuth({
      id: '1',
      email: 'test@ols.fr',
      firstName: 'Test',
      lastName: 'User',
      role: 'USER',
    });

    useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('updateUser merges partial data', () => {
    useAuthStore.getState().setAuth({
      id: '1',
      email: 'test@ols.fr',
      firstName: 'Test',
      lastName: 'User',
      role: 'USER',
    });

    useAuthStore.getState().updateUser({ firstName: 'Updated' });

    const state = useAuthStore.getState();
    expect(state.user?.firstName).toBe('Updated');
    expect(state.user?.lastName).toBe('User');
    expect(state.user?.email).toBe('test@ols.fr');
  });

  it('updateUser does nothing when user is null', () => {
    useAuthStore.getState().updateUser({ firstName: 'Nope' });

    expect(useAuthStore.getState().user).toBeNull();
  });

  it('isGuest returns true for a guest', () => {
    useAuthStore.getState().setAuth({
      id: '3',
      email: 'guest_abc@ols.fr',
      firstName: 'Guest',
      lastName: '',
      role: 'GUEST',
    });

    expect(useAuthStore.getState().isGuest()).toBe(true);
  });

  it('isGuest returns false for a regular user', () => {
    useAuthStore.getState().setAuth({
      id: '1',
      email: 'test@ols.fr',
      firstName: 'Test',
      lastName: 'User',
      role: 'USER',
    });

    expect(useAuthStore.getState().isGuest()).toBe(false);
  });

  it('isGuest returns false when not authenticated', () => {
    expect(useAuthStore.getState().isGuest()).toBe(false);
  });

  // persistAuthState is the localStorage write boundary. It must NOT leak a real
  // user's PII to localStorage (AgDR-0050 #5 / AgDR-0131 / AgDR-0133), while still
  // persisting the anonymous guest user (no PII, not restorable via me()).
  describe('persistAuthState (localStorage write boundary)', () => {
    const realUser: User = {
      id: '1',
      email: 'test@ols.fr',
      firstName: 'Test',
      lastName: 'User',
      role: 'USER',
    };
    const guestUser: User = {
      id: '3',
      email: '',
      firstName: '',
      lastName: '',
      role: 'GUEST',
    };

    it('does NOT persist a real user (PII stays out of localStorage)', () => {
      const persisted = persistAuthState({
        user: realUser,
        isAuthenticated: true,
      });

      expect(persisted.user).toBeNull();
      expect(persisted.isAuthenticated).toBe(true);
    });

    it('persists the anonymous guest user (no PII; me() cannot restore it)', () => {
      const persisted = persistAuthState({
        user: guestUser,
        isAuthenticated: true,
      });

      expect(persisted.user).toEqual(guestUser);
      expect(persisted.isAuthenticated).toBe(true);
    });

    it('persists nothing identifying when logged out', () => {
      const persisted = persistAuthState({
        user: null,
        isAuthenticated: false,
      });

      expect(persisted.user).toBeNull();
      expect(persisted.isAuthenticated).toBe(false);
    });
  });
});
