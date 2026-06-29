import { useCallback, useRef } from 'react';

import { turnCredentialsControllerGetTurnCredentials } from '@/api/generated/video-call/video-call';
import { logger } from '@/lib/logger';

import type { MediaErrorKind } from '../stores/video-call-store';
import { useVideoCallStore } from '../stores/video-call-store';
import type {
  CallAnswerEvent,
  CallExistingPeersEvent,
  CallIceEvent,
  CallOfferEvent,
  CallPeerJoinedEvent,
  CallPeerLeftEvent,
  CallPeerMuteEvent,
  CallRejectedEvent,
} from '../types';
import { useVideoCallSignaling } from './use-video-call-signaling';

const log = logger.tagged('video-call-webrtc');

function classifyMediaError(err: unknown): MediaErrorKind {
  if (err instanceof DOMException) {
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') return 'not-found';
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      return 'not-allowed';
    if (err.name === 'NotReadableError' || err.name === 'TrackStartError') return 'not-readable';
  }
  return 'generic';
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

// WebRTC mesh hard cap (AgDR-LOCAL-0014): at most 4 participants total — i.e. the
// local user + up to 3 remote peers. A 5th participant is refused client-side and
// the "Call full — max 4 participants" surface is shown.
const MAX_PARTICIPANTS = 4;
const MAX_REMOTE_PEERS = MAX_PARTICIPANTS - 1;

// peerId (socketId) → RTCPeerConnection. A SINGLE module-level map shared by
// every useVideoCall() mount (#297): the /video-call socket + its signal
// listeners are already a singleton (use-video-call-signaling), but a per-mount
// pcsRef let the call-provider's peer map diverge from the one the (singleton)
// signaling handler mutated — remote streams silently went missing. One map
// keeps them in sync; cleanupPeerConnections() clears it on call teardown.
const sharedPcs = new Map<string, RTCPeerConnection>();

export function useVideoCall() {
  const store = useVideoCallStore();
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(sharedPcs);
  // Per-call ICE config: STUN-only by default; an ephemeral coturn TURN entry
  // (#635 / AgDR-LOCAL-0014 trip-wire a) is merged in before each call when the
  // relay is configured. Held in a ref so createPc reads the latest value.
  const rtcConfigRef = useRef<RTCConfiguration>(RTC_CONFIG);

  // Mesh cap guard (AgDR-LOCAL-0014, issue #298). The store's `remotePeers` is the
  // authoritative live-peer count: it tracks both placeholder-joined peers (an
  // existing peer that received call:peer-joined but hasn't negotiated a PC yet)
  // and fully connected ones. Returns true when adding `peerId` would NOT exceed
  // the cap; an already-known peer is always allowed (re-negotiation / duplicate
  // event must not be refused).
  const canAddPeer = useCallback((peerId: string): boolean => {
    const peers = useVideoCallStore.getState().remotePeers;
    if (peers.some((p) => p.peerId === peerId)) return true;
    if (peers.length >= MAX_REMOTE_PEERS) {
      log.warn('Refusing peer — mesh cap reached', peerId);
      useVideoCallStore.getState().setCallFull(true);
      return false;
    }
    return true;
  }, []);

  const createPc = useCallback(
    (peerId: string, userId: number) => {
      const pc = new RTCPeerConnection(rtcConfigRef.current);

      pc.ontrack = (evt) => {
        log.debug('Track received from', peerId);
        const [remoteStream] = evt.streams;
        if (remoteStream) {
          store.updateRemotePeerStream(peerId, remoteStream);
        }
      };

      pc.onicecandidate = (evt) => {
        if (evt.candidate) {
          signaling.sendIce(peerId, evt.candidate.toJSON());
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          store.removeRemotePeer(peerId);
          pcsRef.current.delete(peerId);
        }
      };

      // Add local tracks to the new connection
      store.localStream?.getTracks().forEach((track) => {
        pc.addTrack(track, store.localStream!);
      });

      store.addRemotePeer({ peerId, userId, stream: null, audioMuted: false, videoOff: false });
      pcsRef.current.set(peerId, pc);
      return pc;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- store ref is stable; signaling bound below
    [store],
  );

  const handleOffer = useCallback(
    async ({ from, userId, sdp }: CallOfferEvent) => {
      log.debug('Received offer from', from);
      if (!canAddPeer(from)) return;
      const pc = createPc(from, userId);
      await pc.setRemoteDescription(sdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      signaling.sendAnswer(from, answer);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- createPc is stable via useCallback but causes a cycle if included
    [createPc, canAddPeer],
  );

  const handleAnswer = useCallback(async ({ from, sdp }: CallAnswerEvent) => {
    log.debug('Received answer from', from);
    const pc = pcsRef.current.get(from);
    await pc?.setRemoteDescription(sdp);
  }, []);

  const handleIce = useCallback(async ({ from, candidate }: CallIceEvent) => {
    const pc = pcsRef.current.get(from);
    await pc?.addIceCandidate(candidate);
  }, []);

  const handlePeerJoined = useCallback(
    ({ peerId, userId }: CallPeerJoinedEvent) => {
      log.debug('Peer joined', peerId);
      // Existing peer receives newcomer notification — do nothing; newcomer initiates offers.
      // Enforce the mesh cap here too: a 5th participant must not be added (issue #298).
      if (!canAddPeer(peerId)) return;
      store.addRemotePeer({ peerId, userId, stream: null, audioMuted: false, videoOff: false });
    },
    [store, canAddPeer],
  );

  const handlePeerLeft = useCallback(
    ({ peerId }: CallPeerLeftEvent) => {
      log.debug('Peer left', peerId);
      pcsRef.current.get(peerId)?.close();
      pcsRef.current.delete(peerId);
      store.removeRemotePeer(peerId);
    },
    [store],
  );

  const handlePeerMute = useCallback(
    ({ peerId, audioMuted }: CallPeerMuteEvent) => {
      store.updateRemotePeerMute(peerId, audioMuted);
    },
    [store],
  );

  // One callee declined the invite — drop only that callee, never end the call for
  // everyone (issue #299). Close + remove any peer connection belonging to that
  // user (multi-party) and clear an outstanding placeholder. The established call
  // (and the caller's own session) stays up; teardown is reserved for call:error /
  // explicit hang-up.
  const handlePeerRejected = useCallback(
    ({ userId }: CallRejectedEvent) => {
      log.debug('Peer declined invite', userId);
      const peers = useVideoCallStore.getState().remotePeers.filter((p) => p.userId === userId);
      for (const { peerId } of peers) {
        pcsRef.current.get(peerId)?.close();
        pcsRef.current.delete(peerId);
        store.removeRemotePeer(peerId);
      }
    },
    [store],
  );

  const handleExistingPeers = useCallback(
    async ({ peers }: CallExistingPeersEvent) => {
      log.debug('Existing peers', peers.length);
      for (const { peerId, userId } of peers) {
        // Stop once the cap would be exceeded — the newcomer joined a room that is
        // already full (self + existing peers > 4) (issue #298).
        if (!canAddPeer(peerId)) break;
        const pc = createPc(peerId, userId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        signaling.sendOffer(peerId, offer);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- createPc is stable via useCallback but causes a cycle if included
    [createPc, canAddPeer],
  );

  const cleanupPeerConnections = useCallback(() => {
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
  }, []);

  const signaling = useVideoCallSignaling({
    onOffer: (e) => void handleOffer(e),
    onAnswer: (e) => void handleAnswer(e),
    onIce: (e) => void handleIce(e),
    onPeerJoined: handlePeerJoined,
    onPeerLeft: handlePeerLeft,
    onExistingPeers: (e) => void handleExistingPeers(e),
    onPeerMute: handlePeerMute,
    onPeerRejected: handlePeerRejected,
    onReset: cleanupPeerConnections,
  });

  // Fetch ephemeral TURN credentials and merge them into the ICE config before a
  // call starts. The raw coturn secret never reaches the browser — only this
  // short-lived pair (#635). On any failure we keep STUN-only (pre-#635
  // behaviour) and never block the call.
  const loadTurnConfig = useCallback(async () => {
    try {
      const creds = await turnCredentialsControllerGetTurnCredentials();
      rtcConfigRef.current = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: creds.urls, username: creds.username, credential: creds.credential },
        ],
      };
    } catch {
      rtcConfigRef.current = RTC_CONFIG;
      log.debug('TURN unavailable — falling back to STUN-only');
    }
  }, []);

  const startCall = useCallback(
    async (conversationId: number, participantUserIds?: number[]) => {
      store.setMediaError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        store.setLocalStream(stream);
        await loadTurnConfig();
        store.setConversationId(conversationId);
        store.setStatus('outgoing');
        signaling.startCall(conversationId, participantUserIds);
        store.setRoomId(`call:${conversationId}`);
        store.setStatus('active');
      } catch (err) {
        log.error('Could not get media', err);
        store.setMediaError(classifyMediaError(err));
      }
    },
    [store, signaling, loadTurnConfig],
  );

  const joinCall = useCallback(
    async (roomId: string) => {
      store.setMediaError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        store.setLocalStream(stream);
        await loadTurnConfig();
        store.setStatus('active');
        store.setIncomingCall(null);
        signaling.joinCall(roomId);
      } catch (err) {
        log.error('Could not get media', err);
        store.setMediaError(classifyMediaError(err));
      }
    },
    [store, signaling, loadTurnConfig],
  );

  const endCall = useCallback(() => {
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
    signaling.leaveCall();
    store.reset();
  }, [store, signaling]);

  const rejectCall = useCallback(
    (roomId: string) => {
      signaling.rejectCall(roomId);
      store.setIncomingCall(null);
    },
    [store, signaling],
  );

  const toggleAudio = useCallback(() => {
    store.toggleLocalAudio();
    // Relay new mute state to all peers (toggle: if currently muted → unmute → send false)
    signaling.sendMute(!store.localAudioMuted);
  }, [store, signaling]);

  return {
    status: store.status,
    localStream: store.localStream,
    remotePeers: store.remotePeers,
    localAudioMuted: store.localAudioMuted,
    localVideoOff: store.localVideoOff,
    incomingCall: store.incomingCall,
    mediaError: store.mediaError,
    clearMediaError: () => store.setMediaError(null),
    callFull: store.callFull,
    clearCallFull: () => store.setCallFull(false),
    startCall,
    joinCall,
    endCall,
    rejectCall,
    toggleAudio,
    toggleVideo: store.toggleLocalVideo,
  };
}
