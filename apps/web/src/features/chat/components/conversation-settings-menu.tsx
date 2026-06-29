import { useTranslation } from 'react-i18next';
import {
  Ban,
  Bell,
  BellOff,
  LogOut,
  MoreVertical,
  Palette,
  Pencil,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
} from '@/components/ui';

import { useConversationSettings } from '../hooks/use-conversation-settings';
import type { Conversation } from '../types';
import { ColorPalettePicker } from './color-palette-picker';
import {
  AddMemberDialog,
  RemoveMemberDialog,
  RoleManagementDialog,
} from './conversation-settings-member-dialogs';

// ═══════════════════════════════════════════════════════════════════════════
// CONVERSATION SETTINGS MENU — Dropdown with conversation actions
// ═══════════════════════════════════════════════════════════════════════════

const CANCEL_KEY = 'chat.cancel';

interface ConversationSettingsMenuProps {
  conversation: Conversation;
}

export function ConversationSettingsMenu({
  conversation,
}: Readonly<ConversationSettingsMenuProps>) {
  const { t } = useTranslation();
  const {
    isGroup,
    isDM,
    currentId,
    isOwner,
    isOwnerOrAdmin,
    isMutedMessages,
    isMutedMentions,
    otherMember,
    isOtherBlocked,
    showDeleteDialog,
    setShowDeleteDialog,
    showBlockDialog,
    setShowBlockDialog,
    showLeaveDialog,
    setShowLeaveDialog,
    showRenameDialog,
    setShowRenameDialog,
    showAddMemberDialog,
    setShowAddMemberDialog,
    showRemoveMemberDialog,
    setShowRemoveMemberDialog,
    showColorDialog,
    setShowColorDialog,
    showRoleDialog,
    setShowRoleDialog,
    newName,
    setNewName,
    selectedColor,
    setSelectedColor,
    addMembers,
    removeMember,
    updateMemberRole,
    updateColor,
    handleDelete,
    handleLeave,
    handleToggleMuteMessages,
    handleToggleMuteMentions,
    handleBlock,
    handleUnblock,
    handleRename,
  } = useConversationSettings(conversation);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
            <MoreVertical className="h-4 w-4" />
            <span className="sr-only">{t('chat.settings')}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {/* Mute messages */}
          <DropdownMenuItem onClick={handleToggleMuteMessages}>
            {isMutedMessages ? (
              <>
                <Bell className="mr-2 h-4 w-4" />
                {t('chat.unmuteMessages')}
              </>
            ) : (
              <>
                <BellOff className="mr-2 h-4 w-4" />
                {t('chat.muteMessages')}
              </>
            )}
          </DropdownMenuItem>

          {/* Mute mentions */}
          <DropdownMenuItem onClick={handleToggleMuteMentions}>
            {isMutedMentions ? (
              <>
                <Bell className="mr-2 h-4 w-4" />
                {t('chat.unmuteMentions')}
              </>
            ) : (
              <>
                <BellOff className="mr-2 h-4 w-4" />
                {t('chat.muteMentions')}
              </>
            )}
          </DropdownMenuItem>

          {/* Group-only: Rename (OWNER or ADMIN) */}
          {isGroup && isOwnerOrAdmin && (
            <DropdownMenuItem
              onClick={() => {
                setNewName(conversation.name ?? '');
                setShowRenameDialog(true);
              }}
            >
              <Pencil className="mr-2 h-4 w-4" />
              {t('chat.rename')}
            </DropdownMenuItem>
          )}

          {/* Group-only: Change color (OWNER or ADMIN) */}
          {isGroup && isOwnerOrAdmin && (
            <DropdownMenuItem
              onClick={() => {
                setSelectedColor(conversation.color ?? null);
                setShowColorDialog(true);
              }}
            >
              <Palette className="mr-2 h-4 w-4" />
              {t('chat.changeColor')}
            </DropdownMenuItem>
          )}

          {/* Group-only: Add members (OWNER or ADMIN) */}
          {isGroup && isOwnerOrAdmin && (
            <DropdownMenuItem onClick={() => setShowAddMemberDialog(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              {t('chat.addMembers')}
            </DropdownMenuItem>
          )}

          {/* Group-only: Remove member (OWNER or ADMIN) */}
          {isGroup && isOwnerOrAdmin && (
            <DropdownMenuItem onClick={() => setShowRemoveMemberDialog(true)}>
              <UserMinus className="mr-2 h-4 w-4" />
              {t('chat.removeMembers')}
            </DropdownMenuItem>
          )}

          {/* Group-only: Manage roles (OWNER only) */}
          {isGroup && isOwner && (
            <DropdownMenuItem onClick={() => setShowRoleDialog(true)}>
              <ShieldCheck className="mr-2 h-4 w-4" />
              {t('chat.updateRole')}
            </DropdownMenuItem>
          )}

          {/* Group-only: Leave */}
          {isGroup && (
            <DropdownMenuItem onClick={() => setShowLeaveDialog(true)}>
              <LogOut className="mr-2 h-4 w-4" />
              {t('chat.leave')}
            </DropdownMenuItem>
          )}

          {/* DM-only: Block / Unblock user */}
          {isDM &&
            otherMember &&
            (isOtherBlocked ? (
              <DropdownMenuItem onClick={() => handleUnblock()}>
                <Ban className="mr-2 h-4 w-4" />
                {t('chat.unblockUser')}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={() => setShowBlockDialog(true)}
                className="text-destructive"
              >
                <Ban className="mr-2 h-4 w-4" />
                {t('chat.blockUser')}
              </DropdownMenuItem>
            ))}

          <DropdownMenuSeparator />

          {/* Delete */}
          {(isDM || isOwner) && (
            <DropdownMenuItem
              onClick={() => setShowDeleteDialog(true)}
              className="text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {t('chat.deleteConversation')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.deleteConversationTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('chat.deleteConversationDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(CANCEL_KEY)}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()} variant="destructive">
              {t('chat.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Leave confirmation dialog */}
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.leaveTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('chat.leaveDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(CANCEL_KEY)}</AlertDialogCancel>
            <AlertDialogAction onClick={handleLeave}>{t('chat.leave')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Block confirmation dialog */}
      <AlertDialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.blockUserTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('chat.blockUserDesc', { name: otherMember?.fullName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(CANCEL_KEY)}</AlertDialogCancel>
            <AlertDialogAction onClick={handleBlock} variant="destructive">
              {t('chat.block')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename dialog */}
      <AlertDialog open={showRenameDialog} onOpenChange={setShowRenameDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.renameTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('chat.renameDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t('chat.groupName')}
              autoFocus
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(CANCEL_KEY)}</AlertDialogCancel>
            <AlertDialogAction onClick={handleRename} disabled={!newName.trim()}>
              {t('chat.save')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add member dialog */}
      <AddMemberDialog
        open={showAddMemberDialog}
        onOpenChange={setShowAddMemberDialog}
        conversation={conversation}
        addMembers={addMembers}
      />

      {/* Remove member dialog */}
      <RemoveMemberDialog
        open={showRemoveMemberDialog}
        onOpenChange={setShowRemoveMemberDialog}
        conversation={conversation}
        currentUserId={currentId}
        removeMember={removeMember}
      />

      {/* Color picker dialog */}
      <AlertDialog open={showColorDialog} onOpenChange={setShowColorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.changeColor')}</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="py-4">
            <ColorPalettePicker value={selectedColor} onChange={setSelectedColor} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(CANCEL_KEY)}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (selectedColor) {
                  updateColor.mutate(
                    { conversationId: conversation.id, color: selectedColor },
                    { onSuccess: () => setShowColorDialog(false) },
                  );
                }
              }}
              disabled={!selectedColor}
            >
              {t('chat.save')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Role management dialog */}
      <RoleManagementDialog
        open={showRoleDialog}
        onOpenChange={setShowRoleDialog}
        conversation={conversation}
        currentUserId={currentId}
        updateMemberRole={updateMemberRole}
      />
    </>
  );
}
