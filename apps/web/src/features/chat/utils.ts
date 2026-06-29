import type { Conversation } from './types';

export function getInitials(name: string | undefined | null): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function getDisplayName(
  conversation: Conversation,
  currentUserId: string | undefined,
): string {
  if (conversation.name) return conversation.name;
  if (conversation.type === 'DIRECT') {
    const currentId = currentUserId ? Number(currentUserId) : null;
    const other = conversation.members.find((m) => m.userId !== currentId);
    return other?.fullName ?? '';
  }
  return conversation.members.map((m) => m.fullName).join(', ');
}
