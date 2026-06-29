import { useCallback, useEffect, useRef } from 'react';
import { type Socket } from 'socket.io-client';

import { createNamespaceSocket } from '@/lib/create-socket';
import { logger } from '@/lib/logger';
import { useAuthStore } from '@/stores';

import { useVideoCallStore } from '../stores/video-call-store';
import type {
  CallAnswerEvent,
  CallExistingPeersEvent,
  CallIceEvent,
  CallIncomingEvent,
  CallOfferEvent,
  CallPeerJoinedEvent,
  CallPeerLeftEvent,
  CallPeerMuteEvent,
  CallRejectedEvent,
} from '../types';

const log = logger.tagged('video-call-ws');

// ─── Shared /video-call socket singleton ─────────────────────────────────────
// WebRTC call control + teardown must be emitted on the SAME socket that is in
// the room. A per-mount socket (one per useVideoCall() instance) creates
// duplicate connections, so an emit could land on a socket that never joined the
// room. We keep ONE module-level socket, reused across all hook mounts, and
// ref-count the connect/disconnect lifecycle so one unmount doesn't disconnect a
// socket another mount still relies on.
let sharedSocket: Socket | null = null;
let listenersRegistered = false;
let connectionRefCount = 0;
let connectTimer: ReturnType<typeof setTimeout> | null = null;

function getSharedSocket(): Socket {
  sharedSocket ??= createNamespaceSocket('/video-call');
  return sharedSocket;
}

function acquireConnection(socket: Socket): void {
  connectionRefCount += 1;
  if (connectionRefCount === 1) {
    // First consumer — defer the initial connect to avoid a startup race.
    connectTimer = setTimeout(() => socket.connect(), 1_500);
  }
}

function releaseConnection(socket: Socket): void {
  connectionRefCount = Math.max(0, connectionRefCount - 1);
  if (connectionRefCount === 0) {
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
    socket.disconnect();
  }
}

export interface SignalingHandlers {
  onOffer: (e: CallOfferEvent) => void;
  onAnswer: (e: CallAnswerEvent) => void;
  onIce: (e: CallIceEvent) => void;
  onPeerJoined: (e: CallPeerJoinedEvent) => void;
  onPeerLeft: (e: CallPeerLeftEvent) => void;
  onExistingPeers: (e: CallExistingPeersEvent) => void;
  onPeerMute: (e: CallPeerMuteEvent) => void;
  /**
   * A single remote peer declined a pending invite — drop that peer / clear that
   * pending invite only; do NOT tear down an established call (issue #299).
   */
  onPeerRejected?: (e: CallRejectedEvent) => void;
  /** Called when the call is forcefully reset (error) — caller should close PeerConnections */
  onReset?: () => void;
}

// Module-level pointer to the handlers of the currently-mounted hook. The shared
// socket's listeners are registered once and dispatch through this, so a second
// mount doesn't double-register listeners. The active call owner is the
// last-mounted hook (mirrors the previous per-socket-in-room behaviour).
let activeHandlers: SignalingHandlers | null = null;

function registerSharedListeners(socket: Socket, setIncomingCall: (e: CallIncomingEvent) => void) {
  socket.on('connect', () => log.info('Video call signaling connected'));
  socket.on('disconnect', () => log.debug('Video call signaling disconnected'));
  socket.on('connect_error', (err) => log.debug('Video call signaling error', err.message));

  socket.on('call:incoming', (e: CallIncomingEvent) => {
    log.debug('Incoming call from', e.callerName, 'room', e.roomId);
    setIncomingCall(e);
  });

  socket.on('call:existing-peers', (e: CallExistingPeersEvent) =>
    activeHandlers?.onExistingPeers(e),
  );
  socket.on('call:peer-joined', (e: CallPeerJoinedEvent) => activeHandlers?.onPeerJoined(e));
  socket.on('call:peer-left', (e: CallPeerLeftEvent) => activeHandlers?.onPeerLeft(e));
  socket.on('call:mute', (e: CallPeerMuteEvent) => activeHandlers?.onPeerMute(e));
  socket.on('call:offer', (e: CallOfferEvent) => activeHandlers?.onOffer(e));
  socket.on('call:answer', (e: CallAnswerEvent) => activeHandlers?.onAnswer(e));
  socket.on('call:ice', (e: CallIceEvent) => activeHandlers?.onIce(e));

  // A single callee declining only removes THAT callee — it never tears down an
  // established call for everyone (issue #299). The handler drops that peer /
  // clears the pending invite; teardown is reserved for call:error.
  socket.on('call:rejected', (e: CallRejectedEvent) => {
    log.debug('Peer rejected call', e.userId);
    activeHandlers?.onPeerRejected?.(e);
  });

  socket.on('call:error', ({ message }: { message: string }) => {
    log.error('Call error', message);
    activeHandlers?.onReset?.();
    useVideoCallStore.getState().reset();
  });
}

export function useVideoCallSignaling(handlers: SignalingHandlers) {
  const userId = useAuthStore((s) => (s.user?.id ? Number(s.user.id) : null));
  const setIncomingCall = useVideoCallStore((s) => s.setIncomingCall);

  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
    activeHandlers = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!userId) return;

    const socket = getSharedSocket();
    // Register the shared listeners exactly once for the lifetime of the singleton
    // socket; subsequent mounts reuse them and just become the active handler.
    if (!listenersRegistered) {
      registerSharedListeners(socket, setIncomingCall);
      listenersRegistered = true;
    }
    activeHandlers = handlersRef.current;
    acquireConnection(socket);

    return () => {
      // Only relinquish ownership if we still hold it; a later mount may have
      // taken over as the active handler.
      if (activeHandlers === handlersRef.current) {
        activeHandlers = null;
      }
      releaseConnection(socket);
    };
  }, [userId, setIncomingCall]);

  const startCall = useCallback((conversationId: number, participantUserIds?: number[]) => {
    getSharedSocket().emit('call:start', { conversationId, participantUserIds });
  }, []);

  const joinCall = useCallback((roomId: string) => {
    getSharedSocket().emit('call:join', { roomId });
  }, []);

  const leaveCall = useCallback(() => {
    getSharedSocket().emit('call:leave');
  }, []);

  const rejectCall = useCallback((roomId: string) => {
    getSharedSocket().emit('call:reject', { roomId });
  }, []);

  const sendOffer = useCallback((to: string, sdp: RTCSessionDescriptionInit) => {
    getSharedSocket().emit('call:offer', { to, sdp });
  }, []);

  const sendAnswer = useCallback((to: string, sdp: RTCSessionDescriptionInit) => {
    getSharedSocket().emit('call:answer', { to, sdp });
  }, []);

  const sendIce = useCallback((to: string, candidate: RTCIceCandidateInit) => {
    getSharedSocket().emit('call:ice', { to, candidate });
  }, []);

  const sendMute = useCallback((muted: boolean) => {
    getSharedSocket().emit('call:mute', { muted });
  }, []);

  return { startCall, joinCall, leaveCall, rejectCall, sendOffer, sendAnswer, sendIce, sendMute };
}
