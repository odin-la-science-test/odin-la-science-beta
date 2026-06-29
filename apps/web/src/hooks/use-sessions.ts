import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authApi } from '@/api';
import { toast } from '@/hooks';

export const useSessions = () =>
  useQuery({
    queryKey: ['sessions'],
    queryFn: () => authApi.getSessions().then((r) => r.data.data),
  });

export const useRevokeSession = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: () => {
      toast({ title: t('profile.sessionRevoked') });
      return queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });
};

export const useRevokeAllOtherSessions = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: () => authApi.revokeAllOtherSessions(),
    onSuccess: () => {
      toast({ title: t('profile.allSessionsRevoked') });
      return queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });
};
