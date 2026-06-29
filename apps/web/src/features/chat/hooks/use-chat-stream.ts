import { useAuthStore } from '@/stores';

import { useChatWebSocket } from './use-chat-websocket';

/**
 * Global WebSocket provider for chat — called from AppShell via notificationProvider.useStream.
 * Reads userId from auth store so it works outside the chat page boundary.
 */
export function useChatStream(): void {
  const userId = useAuthStore((s) => (s.user?.id ? Number(s.user.id) : null));
  useChatWebSocket(userId);
}
