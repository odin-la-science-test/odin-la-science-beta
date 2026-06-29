import { useState } from 'react';

import { useAuthStore } from '@/stores';

import {
  useAddMembers,
  useBlockedUsers,
  useBlockUser,
  useDeleteConversation,
  useLeaveConversation,
  useRemoveMember,
  useRenameConversation,
  useUnblockUser,
  useUpdateColor,
  useUpdateMemberRole,
  useUpdateNotificationPreferences,
} from '../hooks';
import { useChatStore } from '../stores/chat-store';
import type { Conversation } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// USE CONVERSATION SETTINGS — State, mutations, and handlers for settings menu
// ═══════════════════════════════════════════════════════════════════════════

export function useConversationSettings(conversation: Conversation) {
  const currentUser = useAuthStore((s) => s.user);
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);

  const deleteConversation = useDeleteConversation();
  const leaveConversation = useLeaveConversation();
  const updateNotificationPreferences = useUpdateNotificationPreferences();
  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();
  const { data: blockedUsers } = useBlockedUsers();
  const renameConversation = useRenameConversation();
  const addMembers = useAddMembers();
  const removeMember = useRemoveMember();
  const updateMemberRole = useUpdateMemberRole();
  const updateColor = useUpdateColor();

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false);
  const [showRemoveMemberDialog, setShowRemoveMemberDialog] = useState(false);
  const [showColorDialog, setShowColorDialog] = useState(false);
  const [showRoleDialog, setShowRoleDialog] = useState(false);
  const [newName, setNewName] = useState(conversation.name ?? '');
  const [selectedColor, setSelectedColor] = useState<string | null>(conversation.color ?? null);

  // ── Derived state ──
  const isGroup = conversation.type === 'GROUP';
  const isDM = conversation.type === 'DIRECT';
  const currentId = currentUser?.id ? Number(currentUser.id) : null;
  const currentMember = conversation.members.find((m) => m.userId === currentId);
  const isOwner = currentMember?.role === 'OWNER';
  const isAdmin = currentMember?.role === 'ADMIN';
  const isOwnerOrAdmin = isOwner || isAdmin;
  const isMutedMessages = currentMember?.mutedMessages ?? false;
  const isMutedMentions = currentMember?.mutedMentions ?? false;

  // For DMs, find the other user
  const otherMember = isDM ? conversation.members.find((m) => m.userId !== currentId) : null;
  const isOtherBlocked = otherMember
    ? (blockedUsers ?? []).some((b) => b.userId === otherMember.userId)
    : false;

  // ── Handlers ──
  const handleDelete = () => {
    deleteConversation.mutate(conversation.id, {
      onSuccess: () => {
        setActiveConversation(null);
        setShowDeleteDialog(false);
      },
    });
  };

  const handleLeave = () => {
    leaveConversation.mutate(conversation.id, {
      onSuccess: () => {
        setActiveConversation(null);
        setShowLeaveDialog(false);
      },
    });
  };

  const handleToggleMuteMessages = () => {
    updateNotificationPreferences.mutate({
      conversationId: conversation.id,
      preferences: { mutedMessages: !isMutedMessages, mutedMentions: isMutedMentions },
    });
  };

  const handleToggleMuteMentions = () => {
    updateNotificationPreferences.mutate({
      conversationId: conversation.id,
      preferences: { mutedMessages: isMutedMessages, mutedMentions: !isMutedMentions },
    });
  };

  const handleBlock = () => {
    if (otherMember) {
      blockUser.mutate(otherMember.userId, {
        onSuccess: () => {
          setActiveConversation(null);
          setShowBlockDialog(false);
        },
      });
    }
  };

  const handleUnblock = () => {
    if (otherMember) {
      unblockUser.mutate(otherMember.userId, {
        onSuccess: () => setShowBlockDialog(false),
      });
    }
  };

  const handleRename = () => {
    if (newName.trim()) {
      renameConversation.mutate(
        { conversationId: conversation.id, name: newName.trim() },
        { onSuccess: () => setShowRenameDialog(false) },
      );
    }
  };

  return {
    // Derived state
    isGroup,
    isDM,
    currentId,
    currentMember,
    isOwner,
    isAdmin,
    isOwnerOrAdmin,
    isMutedMessages,
    isMutedMentions,
    otherMember,
    isOtherBlocked,
    // Dialog state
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
    // Mutation objects (passed to sub-dialogs)
    addMembers,
    removeMember,
    updateMemberRole,
    updateColor,
    // Handlers
    handleDelete,
    handleLeave,
    handleToggleMuteMessages,
    handleToggleMuteMentions,
    handleBlock,
    handleUnblock,
    handleRename,
  };
}
