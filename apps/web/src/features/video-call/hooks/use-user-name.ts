import { useQuery } from '@tanstack/react-query';

import { userControllerFindById } from '@/api/generated/users/users';
import { formatUserName } from '@/lib/format';

export function useUserName(userId: number): string {
  const { data } = useQuery({
    queryKey: ['users', userId],
    queryFn: () => userControllerFindById(userId),
    staleTime: 5 * 60 * 1000,
    enabled: userId > 0,
  });
  if (!data) return `...`;
  return formatUserName(data) || `${userId}`;
}
