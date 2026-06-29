import { useAuthStore } from '@/stores/auth-store';

// ═══════════════════════════════════════════════════════════════════════════
// GUEST ACCESS POLICY — Single source of truth for guest restrictions
//
// All "can a guest do X?" logic is centralised here.
// Components use useGuestGuard() (hook) or these utilities.
// ═══════════════════════════════════════════════════════════════════════════

/** Routes guests CANNOT reach (redirected to /) */
const GUEST_BLOCKED_ROUTES = ['/profile', '/workspace'];

/** Routes guests can visit in read-only mode */
const GUEST_READONLY_ROUTES = ['/settings'];

/** Checks whether a route is blocked for guests */
export function isGuestBlockedRoute(pathname: string): boolean {
  return GUEST_BLOCKED_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/'));
}

/** Checks whether a route is read-only for guests */
export function isGuestReadOnlyRoute(pathname: string): boolean {
  return GUEST_READONLY_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/'));
}

/**
 * Checks whether the current user is a guest (usable outside React).
 * For React components, prefer useGuestGuard().
 */
export function isGuestUser(): boolean {
  return useAuthStore.getState().user?.role === 'GUEST';
}
