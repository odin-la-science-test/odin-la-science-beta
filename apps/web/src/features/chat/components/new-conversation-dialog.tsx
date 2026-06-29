import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';

import type { UserSearchResult } from '@/api/endpoints/users';
import { UserAvatar } from '@/components/common/user-avatar';
import { SlidePanel } from '@/components/modules/shared';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
} from '@/components/ui';
import { useSearchUsers } from '@/hooks/use-search-users';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';

import {
  useCreateChannel,
  useCreateDirectConversation,
  useCreateGroupConversation,
} from '../hooks';
import { useChatStore } from '../stores/chat-store';

// ═══════════════════════════════════════════════════════════════════════════
// NEW CONVERSATION DIALOG — Search users and start a DM or create a group
// ═══════════════════════════════════════════════════════════════════════════

interface NewConversationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type TabMode = 'dm' | 'group' | 'channel';

export function NewConversationDialog({
  open,
  onOpenChange,
}: Readonly<NewConversationDialogProps>) {
  const { t } = useTranslation();
  const layoutMode = useWorkspaceStore((s) => s.layoutMode);
  const [mode, setMode] = useState<TabMode>('dm');
  const [query, setQuery] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<UserSearchResult[]>([]);
  const [channelDescription, setChannelDescription] = useState('');
  const [channelIsPublic, setChannelIsPublic] = useState(true);
  const { data: users, isLoading } = useSearchUsers(query);
  const createDirectConversation = useCreateDirectConversation();
  const createGroupConversation = useCreateGroupConversation();
  const createChannel = useCreateChannel();
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);

  const resetState = () => {
    setQuery('');
    setGroupName('');
    setSelectedMembers([]);
    setChannelDescription('');
    setChannelIsPublic(true);
    setMode('dm');
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) resetState();
    onOpenChange(newOpen);
  };

  // ─── DM Mode ───

  const handleSelectUser = (userId: number) => {
    createDirectConversation.mutate(
      { recipientId: userId },
      {
        onSuccess: (conversation) => {
          setActiveConversation(conversation.id);
          handleOpenChange(false);
        },
      },
    );
  };

  // ─── Group Mode ───

  const toggleMember = (user: UserSearchResult) => {
    setSelectedMembers((prev) => {
      const exists = prev.find((m) => m.id === user.id);
      if (exists) return prev.filter((m) => m.id !== user.id);
      return [...prev, user];
    });
  };

  const isMemberSelected = (userId: number) => selectedMembers.some((m) => m.id === userId);

  const handleCreateGroup = () => {
    if (!groupName.trim() || selectedMembers.length < 2) return;

    // The backend CreateGroupConversationDto (strictObject) accepts only name/
    // memberIds — color is not modelled, so the group UI does not collect it
    // (#265). Group color can be set later via the conversation settings.
    createGroupConversation.mutate(
      {
        name: groupName.trim(),
        memberIds: selectedMembers.map((m) => m.id),
      },
      {
        onSuccess: (conversation) => {
          setActiveConversation(conversation.id);
          handleOpenChange(false);
        },
      },
    );
  };

  // ─── Channel Mode ───

  const handleCreateChannel = () => {
    if (!groupName.trim()) return;

    // The backend CreateChannelDto (strictObject) accepts only name/description/
    // isPublic — color and initial members are not modelled, so they are not
    // collected by the channel UI (#265). Members join a channel afterwards.
    createChannel.mutate(
      {
        name: groupName.trim(),
        description: channelDescription.trim() || undefined,
        isPublic: channelIsPublic,
      },
      {
        onSuccess: (conversation) => {
          setActiveConversation(conversation.id);
          handleOpenChange(false);
        },
      },
    );
  };

  const content = (
    <>
      {/* Tab toggle: DM / Group / Channel */}
      <div className="flex border-b border-border/30">
        <button
          onClick={() => {
            setMode('dm');
            setSelectedMembers([]);
          }}
          className={cn(
            'flex-1 py-2.5 text-center text-sm font-medium transition-colors',
            mode === 'dm'
              ? 'border-b-2 border-[var(--module-accent)] text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t('chat.dmTab')}
        </button>
        <button
          onClick={() => setMode('group')}
          className={cn(
            'flex-1 py-2.5 text-center text-sm font-medium transition-colors',
            mode === 'group'
              ? 'border-b-2 border-[var(--module-accent)] text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t('chat.groupTab')}
        </button>
        <button
          onClick={() => {
            setMode('channel');
            setSelectedMembers([]);
          }}
          className={cn(
            'flex-1 py-2.5 text-center text-sm font-medium transition-colors',
            mode === 'channel'
              ? 'border-b-2 border-[var(--module-accent)] text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t('chat.channelTab')}
        </button>
      </div>

      {/* Group/Channel name input */}
      {(mode === 'group' || mode === 'channel') && (
        <div className="space-y-3 px-4 pt-4">
          <Input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder={mode === 'channel' ? t('chat.channelTab') : t('chat.groupNamePlaceholder')}
          />
          {mode === 'channel' && (
            <Textarea
              value={channelDescription}
              onChange={(e) => setChannelDescription(e.target.value)}
              placeholder={t('chat.channelDescription')}
              className="resize-none"
              rows={2}
              aiCorrection={false}
            />
          )}
          {mode === 'channel' && (
            <button
              type="button"
              onClick={() => setChannelIsPublic((v) => !v)}
              className={cn(
                'flex w-full items-center justify-between rounded-md border border-input px-3 py-2 text-sm transition-colors',
                'hover:bg-muted/50',
              )}
            >
              <span>{channelIsPublic ? t('chat.publicChannel') : t('chat.privateChannel')}</span>
              <span
                className={cn(
                  'relative h-5 w-9 rounded-full transition-colors',
                  channelIsPublic ? 'bg-[var(--module-accent)]' : 'bg-border',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform',
                    channelIsPublic ? 'translate-x-4' : 'translate-x-0.5',
                  )}
                />
              </span>
            </button>
          )}
        </div>
      )}

      {/* Selected members chips (group mode only — channels add members after
          creation, the create DTO does not accept an initial member list) */}
      {mode === 'group' && selectedMembers.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pt-3">
          {selectedMembers.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() => toggleMember(member)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--module-accent)]/10 px-2 py-0.5 text-xs text-[var(--module-accent)] transition-colors hover:bg-[var(--module-accent)]/20"
            >
              {member.firstName} {member.lastName}
              <X className="h-3 w-3" />
            </button>
          ))}
          <span className="self-center text-xs text-muted-foreground">
            {t('chat.selectedCount', { count: selectedMembers.length })}
          </span>
        </div>
      )}

      {/* User search + results — only DM and group pick users. Channels collect
          no members at creation (the create DTO has no member field, #265). */}
      {mode !== 'channel' && (
        <>
          {/* Search */}
          <div className="p-4">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('chat.searchUsers')}
              autoFocus
            />
          </div>

          {/* Results */}
          <div className="px-2 pb-3">
            {isLoading && query.length >= 2 && (
              <div className="space-y-2 p-4">
                {Array.from({ length: 3 }, (_, i) => `skeleton-${i}`).map((key) => (
                  <div key={key} className="h-10 animate-pulse rounded-lg bg-muted/30" />
                ))}
              </div>
            )}

            {!isLoading && users?.length === 0 && query.length >= 2 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {t('chat.noResults')}
              </p>
            )}

            {users?.map((user) => {
              const selected = isMemberSelected(user.id);

              return (
                <button
                  key={user.id}
                  onClick={() => (mode === 'dm' ? handleSelectUser(user.id) : toggleMember(user))}
                  disabled={mode === 'dm' && createDirectConversation.isPending}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left',
                    'transition-colors duration-200 hover:bg-muted/50',
                    'disabled:pointer-events-none disabled:opacity-50',
                    selected && 'bg-[var(--module-accent)]/5',
                  )}
                >
                  <UserAvatar
                    userId={user.id}
                    avatarId={user.avatarId}
                    name={`${user.firstName} ${user.lastName}`}
                    size="sm"
                    showPresence={false}
                    className="h-8 w-8 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  {mode === 'group' && selected && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--module-accent)]" />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Create group button (group mode only) */}
      {mode === 'group' && (
        <div className="border-t border-border/30 px-4 pt-3 pb-4">
          {selectedMembers.length < 2 && (
            <p className="mb-2 text-center text-xs text-muted-foreground">
              {t('chat.minMembersRequired')}
            </p>
          )}
          <Button
            onClick={handleCreateGroup}
            disabled={
              !groupName.trim() || selectedMembers.length < 2 || createGroupConversation.isPending
            }
            variant="accent"
            className="w-full"
          >
            {createGroupConversation.isPending ? t('chat.creating') : t('chat.createGroup')}
          </Button>
        </div>
      )}

      {/* Create channel button (channel mode only) */}
      {mode === 'channel' && (
        <div className="border-t border-border/30 px-4 pt-3 pb-4">
          <Button
            onClick={handleCreateChannel}
            disabled={!groupName.trim() || createChannel.isPending}
            variant="accent"
            className="w-full"
          >
            {createChannel.isPending ? t('chat.creating') : t('chat.createChannel')}
          </Button>
        </div>
      )}
    </>
  );

  if (layoutMode === 'classic') {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-0">
            <DialogTitle>{t('chat.newConversation')}</DialogTitle>
          </DialogHeader>
          <div className="flex max-h-[70vh] flex-col overflow-y-auto">{content}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <SlidePanel
      isOpen={open}
      onClose={() => handleOpenChange(false)}
      title={t('chat.newConversation')}
      showOverlay
    >
      {content}
    </SlidePanel>
  );
}
