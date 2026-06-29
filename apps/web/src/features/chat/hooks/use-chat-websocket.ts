import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type Socket } from 'socket.io-client';

import { createNamespaceSocket } from '@/lib/create-socket';
import { logger } from '@/lib/logger';

import { chatKeys } from '../hooks';
import { useChatStore } from '../stores/chat-store';
import type { Message } from '../types';
import { wsConversationSchema, wsMessageDeletedSchema, wsMessageSchema } from '../ws-schemas';

const log = logger.tagged('chat-ws');

export type OnWsMessageCallback = (message: Message) => void;

/**
 * Validates a WebSocket payload with a Zod schema.
 * On failure: logs the error and returns null (the message is ignored).
 */
function parseWsPayload<T>(
  schema: { safeParse: (data: unknown) => { success: boolean; data?: T; error?: unknown } },
  payload: unknown,
  event: string,
): T | null {
  const result = schema.safeParse(payload);
  if (!result.success) {
    log.warn(`Invalid WS payload for event "${event}"`, result.error);
    return null;
  }
  return result.data ?? null;
}

/**
 * Manages a Socket.io connection to /messaging for real-time chat.
 * Auth: httpOnly access_token cookie sent automatically via withCredentials.
 * Events: message:new, message:edited, message:deleted, message:reaction, conversation:updated.
 * Live invalidation only — periodic refetch is owned by the query layer
 * (useUnreadCount's refetchInterval), so there is no separate poll here.
 */
export function useChatWebSocket(userId: number | null, onMessage?: OnWsMessageCallback): void {
  const queryClient = useQueryClient();
  const activeConversationId = useChatStore((s) => s.activeConversationId);

  const socketRef = useRef<Socket | null>(null);
  const onMessageRef = useRef<OnWsMessageCallback | undefined>(onMessage);
  // Kept in a ref so the (re)connect handler always resyncs the currently-open
  // conversation without re-subscribing the socket on every conversation change.
  const activeConversationIdRef = useRef<number | null>(activeConversationId);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  /**
   * Re-sync the chat cache after a (re)connect: events missed while the socket
   * was disconnected are lost, so invalidate the conversations list and the open
   * conversation's messages to pull current state (#261). Idempotent.
   */
  const resyncCache = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    void queryClient.invalidateQueries({ queryKey: chatKeys.unreadCount() });
    const convId = activeConversationIdRef.current;
    if (convId) {
      void queryClient.invalidateQueries({
        queryKey: chatKeys.messages(convId),
      });
    }
  }, [queryClient]);

  const handleMessage = useCallback(
    (raw: unknown) => {
      const msg = parseWsPayload(wsMessageSchema, raw, 'message:new');
      if (!msg) return;
      log.debug('message:new', msg.id, 'conv', msg.conversationId);
      void queryClient.invalidateQueries({
        queryKey: chatKeys.messages(msg.conversationId),
      });
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      void queryClient.invalidateQueries({ queryKey: chatKeys.unreadCount() });
      onMessageRef.current?.(msg);
    },
    [queryClient],
  );

  const handleEdited = useCallback(
    (raw: unknown) => {
      const msg = parseWsPayload(wsMessageSchema, raw, 'message:edited');
      if (!msg) return;
      log.debug('message:edited', msg.id);
      void queryClient.invalidateQueries({
        queryKey: chatKeys.messages(msg.conversationId),
      });
    },
    [queryClient],
  );

  const handleDeleted = useCallback(
    (raw: unknown) => {
      const payload = parseWsPayload(wsMessageDeletedSchema, raw, 'message:deleted');
      if (!payload) return;
      log.debug('message:deleted in conv', payload.conversationId);
      void queryClient.invalidateQueries({
        queryKey: chatKeys.messages(payload.conversationId),
      });
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
    [queryClient],
  );

  const handleReaction = useCallback(
    (raw: unknown) => {
      const msg = parseWsPayload(wsMessageSchema, raw, 'message:reaction');
      if (!msg) return;
      log.debug('message:reaction', msg.id);
      void queryClient.invalidateQueries({
        queryKey: chatKeys.messages(msg.conversationId),
      });
    },
    [queryClient],
  );

  const handleConversationUpdated = useCallback(
    (raw: unknown) => {
      const conv = parseWsPayload(wsConversationSchema, raw, 'conversation:updated');
      if (!conv) return;
      log.debug('conversation:updated', conv.id);
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
    [queryClient],
  );

  useEffect(() => {
    if (!userId) return;

    const socket = createNamespaceSocket('/messaging');

    socket.on('connect', () => {
      log.info('Socket.io connected');
      // Pull state missed while disconnected (initial connect + every reconnect).
      resyncCache();
    });

    socket.on('disconnect', () => {
      log.debug('Socket.io disconnected');
    });

    socket.on('connect_error', (err) => {
      log.debug('Socket.io connect error', err.message);
    });

    socket.on('message:new', handleMessage);
    socket.on('message:edited', handleEdited);
    socket.on('message:deleted', handleDeleted);
    socket.on('message:reaction', handleReaction);
    socket.on('conversation:updated', handleConversationUpdated);

    socketRef.current = socket;

    // Defer initial connection to avoid race conditions at app startup
    const connectTimer = setTimeout(() => socket.connect(), 1_500);

    // iOS-Safari pattern (AgDR-0096): mobile browsers freeze/kill backgrounded
    // sockets, so explicitly disconnect when the tab is hidden and reconnect
    // when it becomes visible again. The connect handler resyncs the cache.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        socket.disconnect();
      } else if (!socket.connected) {
        socket.connect();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(connectTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      socket.disconnect();
      socketRef.current = null;
      log.debug('Cleanup complete');
    };
  }, [
    userId,
    queryClient,
    resyncCache,
    handleMessage,
    handleEdited,
    handleDeleted,
    handleReaction,
    handleConversationUpdated,
  ]);

  useEffect(() => {
    if (activeConversationId) {
      log.debug('Active conversation changed to', activeConversationId);
    }
  }, [activeConversationId]);
}
