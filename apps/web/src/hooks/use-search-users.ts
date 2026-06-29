import { useQuery } from '@tanstack/react-query';

import { usersApi } from '@/api';

import { MIN_SEARCH_QUERY_LENGTH } from './search-config';

export const usersKeys = {
  search: (query: string) => ['users', 'search', query] as const,
};

export const useSearchUsers = (query: string) => {
  return useQuery({
    queryKey: usersKeys.search(query),
    queryFn: () => usersApi.search(query).then((res) => res.data),
    enabled: query.length >= MIN_SEARCH_QUERY_LENGTH,
  });
};
