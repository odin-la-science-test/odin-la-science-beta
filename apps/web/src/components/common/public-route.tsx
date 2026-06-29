import type { ReactNode } from 'react';
import { Navigate } from 'react-router';

import { useAuthStore } from '@/stores';

interface PublicRouteProps {
  children: ReactNode;
}

export function PublicRoute({ children }: Readonly<PublicRouteProps>) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isGuest = useAuthStore((state) => state.user?.role === 'GUEST');

  // Guests are authenticated but must still be able to access /register and /login
  if (isAuthenticated && !isGuest) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
