import { type ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import { isGuestBlockedRoute } from '@/lib/guest-access';
import { useAuthStore } from '@/stores';

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: Readonly<ProtectedRouteProps>) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isGuest = useAuthStore((state) => state.user?.role === 'GUEST');
  const location = useLocation();
  // Wait for Zustand persist to rehydrate localStorage before deciding to redirect.
  // Without this, a page reload briefly shows the login page even for authenticated users
  // because isAuthenticated starts as false until the async localStorage read completes.
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist.hasHydrated());

  useEffect(() => {
    if (hydrated) return;
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    // Hydration may have finished between the useState initializer and this effect
    // eslint-disable-next-line react-hooks/set-state-in-effect -- race condition: hydration may complete between useState init and effect registration
    if (useAuthStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, [hydrated]);

  if (!hydrated) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isGuest && isGuestBlockedRoute(location.pathname)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
