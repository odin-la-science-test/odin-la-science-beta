import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';

import { UserAvatar } from '@/components/common/user-avatar';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, Input } from '@/components/ui';
import { useCreateDirectConversation } from '@/features/chat/hooks';
import { useSearchUsers } from '@/hooks/use-search-users';
import { formatUserName } from '@/lib/format';

import { useVideoCall } from '../hooks/use-video-call';

interface NewCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewCallDialog({ open, onOpenChange }: Readonly<NewCallDialogProps>) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const { data: users, isLoading } = useSearchUsers(query);
  const createDirectConversation = useCreateDirectConversation();
  const { startCall } = useVideoCall();

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) setQuery('');
    onOpenChange(isOpen);
  };

  const handleCallUser = (userId: number) => {
    createDirectConversation.mutate(
      { recipientId: userId },
      {
        onSuccess: (conversation) => {
          void startCall(conversation.id, [userId]);
          handleOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('videoCall.newCall')}</DialogTitle>
        </DialogHeader>

        <Input
          placeholder={t('videoCall.searchUsers')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />

        <div className="mt-2 max-h-72 overflow-y-auto">
          {isLoading && (
            <p className="py-6 text-center text-sm text-muted-foreground">{t('common.loading')}</p>
          )}
          {!isLoading && query.length >= 2 && (!users || users.length === 0) && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t('common.noResults')}
            </p>
          )}
          {users?.map((user) => {
            const fullName = formatUserName(user);
            return (
              <div
                key={user.id}
                className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-accent"
              >
                <UserAvatar
                  userId={user.id}
                  avatarId={null}
                  name={fullName}
                  size="sm"
                  showPresence
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 shrink-0"
                  disabled={createDirectConversation.isPending}
                  onClick={() => handleCallUser(user.id)}
                  aria-label={t('videoCall.callUser')}
                >
                  <Phone className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
