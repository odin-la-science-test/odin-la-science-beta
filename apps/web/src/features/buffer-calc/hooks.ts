import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/stores';

import { bufferCalcApi } from './api';

export function useAvailableSolutions() {
  // available-solutions is gated server-side (DenyGuestGuard + RequiresProTierGuard);
  // guests get a 403, so skip the fetch for them — the calculator itself works
  // client-side, only the preset list needs the backend.
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');
  return useQuery({
    queryKey: ['buffer-calc', 'solutions'],
    queryFn: () => bufferCalcApi.getAvailableSolutions().then((r) => r.data),
    enabled: !isGuest,
  });
}
