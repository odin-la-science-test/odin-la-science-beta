import { useAuthStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// USE GUEST GUARD — Centralised hook for guest restrictions
//
// Replaces all scattered `useAuthStore((s) => s.user?.role === 'GUEST')` calls.
// Components consume semantic booleans without needing to know the role.
// ═══════════════════════════════════════════════════════════════════════════

export function useGuestGuard() {
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');

  return {
    /** The current user is a guest */
    isGuest: !!isGuest,
    /** The user can perform writes (hide create/edit/delete buttons) */
    canWrite: !isGuest,
    /** Forms should be read-only */
    isReadOnly: !!isGuest,
    /** Show a sign-up CTA */
    showSignUpCTA: !!isGuest,
  };
}
