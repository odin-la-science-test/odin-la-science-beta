import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, ShieldOff } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Input,
} from '@/components/ui';
import { useSearchUsers } from '@/hooks/use-search-users';

import { type useAddMembers, type useRemoveMember, type useUpdateMemberRole } from '../hooks';
import type { Conversation } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// CONVERSATION SETTINGS MEMBER DIALOGS
// ═══════════════════════════════════════════════════════════════════════════

// ─── Add Member Sub-Dialog ───

export function AddMemberDialog({
  open,
  onOpenChange,
  conversation,
  addMembers,
}: Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: Conversation;
  addMembers: ReturnType<typeof useAddMembers>;
}>) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const { data: users, isLoading } = useSearchUsers(query);

  const existingMemberIds = new Set(conversation.members.map((m) => m.userId));

  const handleAdd = (userId: number) => {
    addMembers.mutate(
      { conversationId: conversation.id, userIds: [userId] },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('chat.addMembersTitle')}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="py-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('chat.searchUsers')}
            autoFocus
          />
        </div>
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {isLoading && query.length >= 2 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {t('chat.loadingOlder')}
            </p>
          )}
          {users
            ?.filter((u) => !existingMemberIds.has(u.id))
            .map((user) => (
              <button
                key={user.id}
                onClick={() => handleAdd(user.id)}
                disabled={addMembers.isPending}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50"
              >
                <span className="font-medium">
                  {user.firstName} {user.lastName}
                </span>
                <span className="text-xs text-muted-foreground">{user.email}</span>
              </button>
            ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Remove Member Sub-Dialog ───

export function RemoveMemberDialog({
  open,
  onOpenChange,
  conversation,
  currentUserId,
  removeMember,
}: Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: Conversation;
  currentUserId: number | null;
  removeMember: ReturnType<typeof useRemoveMember>;
}>) {
  const { t } = useTranslation();

  const handleRemove = (userId: number) => {
    removeMember.mutate(
      { conversationId: conversation.id, userId },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  // Only show members that are not the current user (owner)
  const removableMembers = conversation.members.filter(
    (m) => m.userId !== currentUserId && m.role !== 'OWNER',
  );

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('chat.removeMembersTitle')}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="max-h-48 space-y-1 overflow-y-auto py-2">
          {removableMembers.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {t('chat.noMembersToRemove')}
            </p>
          )}
          {removableMembers.map((member) => (
            <div
              key={member.userId}
              className="flex items-center justify-between gap-3 rounded-lg px-3 py-2"
            >
              <div>
                <span className="text-sm font-medium">{member.fullName}</span>
                <span className="ml-2 text-xs text-muted-foreground">{member.email}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => handleRemove(member.userId)}
                disabled={removeMember.isPending}
              >
                {t('chat.remove')}
              </Button>
            </div>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Role Management Sub-Dialog ───

export function RoleManagementDialog({
  open,
  onOpenChange,
  conversation,
  currentUserId,
  updateMemberRole,
}: Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: Conversation;
  currentUserId: number | null;
  updateMemberRole: ReturnType<typeof useUpdateMemberRole>;
}>) {
  const { t } = useTranslation();

  // Show all members except the owner
  const manageableMembers = conversation.members.filter(
    (m) => m.userId !== currentUserId && m.role !== 'OWNER',
  );

  const handleToggleRole = (userId: number, currentRole: string) => {
    const newRole = currentRole === 'ADMIN' ? 'MEMBER' : 'ADMIN';
    updateMemberRole.mutate({
      conversationId: conversation.id,
      userId,
      role: newRole,
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('chat.updateRole')}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="max-h-48 space-y-1 overflow-y-auto py-2">
          {manageableMembers.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {t('chat.noMembersToRemove')}
            </p>
          )}
          {manageableMembers.map((member) => (
            <div
              key={member.userId}
              className="flex items-center justify-between gap-3 rounded-lg px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{member.fullName}</span>
                {member.role === 'ADMIN' && (
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                    {t('chat.admin')}
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleToggleRole(member.userId, member.role)}
                disabled={updateMemberRole.isPending}
              >
                {member.role === 'ADMIN' ? (
                  <>
                    <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
                    {t('chat.demoteToMember')}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                    {t('chat.promoteToAdmin')}
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
