import { useAuthStore } from '@/stores/auth-store';

import { isGuestBlockedRoute, isGuestReadOnlyRoute, isGuestUser } from './guest-access';

describe('guest-access', () => {
  describe('isGuestBlockedRoute', () => {
    it('blocks /profile', () => {
      expect(isGuestBlockedRoute('/profile')).toBe(true);
    });

    it('blocks /profile/sub-page', () => {
      expect(isGuestBlockedRoute('/profile/security')).toBe(true);
    });

    it('blocks /workspace', () => {
      expect(isGuestBlockedRoute('/workspace')).toBe(true);
    });

    it('does not block /home', () => {
      expect(isGuestBlockedRoute('/home')).toBe(false);
    });

    it('does not block /settings', () => {
      expect(isGuestBlockedRoute('/settings')).toBe(false);
    });

    it('does not block /lab/contacts', () => {
      expect(isGuestBlockedRoute('/lab/contacts')).toBe(false);
    });
  });

  describe('isGuestReadOnlyRoute', () => {
    it('marks /settings as read-only', () => {
      expect(isGuestReadOnlyRoute('/settings')).toBe(true);
    });

    it('marks /settings/sub as read-only', () => {
      expect(isGuestReadOnlyRoute('/settings/appearance')).toBe(true);
    });

    it('does not mark /home as read-only', () => {
      expect(isGuestReadOnlyRoute('/home')).toBe(false);
    });

    it('does not mark /profile as read-only', () => {
      expect(isGuestReadOnlyRoute('/profile')).toBe(false);
    });
  });

  describe('isGuestUser', () => {
    it('returns true when user role is GUEST', () => {
      useAuthStore.setState({
        user: {
          id: '1',
          email: 'guest_abc@ols.fr',
          firstName: 'Guest',
          lastName: '',
          role: 'GUEST',
          avatarId: null,
          authProvider: 'LOCAL',
          emailVerified: false,
        },
      });

      expect(isGuestUser()).toBe(true);
    });

    it('returns false when user role is USER', () => {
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
      });

      expect(isGuestUser()).toBe(false);
    });

    it('returns false when no user', () => {
      useAuthStore.setState({ user: null });

      expect(isGuestUser()).toBe(false);
    });
  });
});
