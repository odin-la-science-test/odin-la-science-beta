import { create } from 'zustand';

import type { CallStatus, IncomingCallInfo, RemotePeer } from '../types';

export type MediaErrorKind = 'not-found' | 'not-allowed' | 'not-readable' | 'generic';

interface VideoCallState {
  status: CallStatus;
  roomId: string | null;
  conversationId: number | null;
  localStream: MediaStream | null;
  remotePeers: RemotePeer[];
  localAudioMuted: boolean;
  localVideoOff: boolean;
  incomingCall: IncomingCallInfo | null;
  mediaError: MediaErrorKind | null;
  /**
   * Set when a 5th participant is refused — the WebRTC mesh is capped at 4 peers
   * (AgDR-LOCAL-0014). Drives the "Call full — max 4 participants" surface.
   */
  callFull: boolean;
  /** Minimized/PiP state of the active-call overlay (AgDR-0229 non-blocking global overlay). */
  minimized: boolean;
  /** Epoch ms when the call connected — drives the live duration indicator. */
  callStartedAt: number | null;

  setStatus: (status: CallStatus) => void;
  setRoomId: (roomId: string | null) => void;
  setConversationId: (id: number | null) => void;
  setLocalStream: (stream: MediaStream | null) => void;
  addRemotePeer: (peer: RemotePeer) => void;
  updateRemotePeerStream: (peerId: string, stream: MediaStream) => void;
  removeRemotePeer: (peerId: string) => void;
  updateRemotePeerMute: (peerId: string, audioMuted: boolean) => void;
  toggleLocalAudio: () => void;
  toggleLocalVideo: () => void;
  setIncomingCall: (info: IncomingCallInfo | null) => void;
  setMediaError: (kind: MediaErrorKind | null) => void;
  setCallFull: (full: boolean) => void;
  setMinimized: (minimized: boolean) => void;
  toggleMinimized: () => void;
  setCallStartedAt: (t: number | null) => void;
  reset: () => void;
}

type VideoCallData = Pick<
  VideoCallState,
  | 'status'
  | 'roomId'
  | 'conversationId'
  | 'localStream'
  | 'remotePeers'
  | 'localAudioMuted'
  | 'localVideoOff'
  | 'incomingCall'
  | 'mediaError'
  | 'callFull'
  | 'minimized'
  | 'callStartedAt'
>;

const initialState: VideoCallData = {
  status: 'idle',
  roomId: null,
  conversationId: null,
  localStream: null,
  remotePeers: [],
  localAudioMuted: false,
  localVideoOff: false,
  incomingCall: null,
  mediaError: null,
  callFull: false,
  minimized: false,
  callStartedAt: null,
};

export const useVideoCallStore = create<VideoCallState>((set) => ({
  ...initialState,

  setStatus: (status) => set({ status }),
  setRoomId: (roomId) => set({ roomId }),
  setConversationId: (conversationId) => set({ conversationId }),
  setLocalStream: (localStream) => set({ localStream }),

  addRemotePeer: (peer) =>
    set((s) => ({
      remotePeers: s.remotePeers.some((p) => p.peerId === peer.peerId)
        ? s.remotePeers
        : [...s.remotePeers, peer],
    })),

  updateRemotePeerStream: (peerId, stream) =>
    set((s) => ({
      remotePeers: s.remotePeers.map((p) => (p.peerId === peerId ? { ...p, stream } : p)),
    })),

  removeRemotePeer: (peerId) =>
    set((s) => ({ remotePeers: s.remotePeers.filter((p) => p.peerId !== peerId) })),

  updateRemotePeerMute: (peerId, audioMuted) =>
    set((s) => ({
      remotePeers: s.remotePeers.map((p) => (p.peerId === peerId ? { ...p, audioMuted } : p)),
    })),

  toggleLocalAudio: () =>
    set((s) => {
      s.localStream?.getAudioTracks().forEach((t) => {
        t.enabled = s.localAudioMuted;
      });
      return { localAudioMuted: !s.localAudioMuted };
    }),

  toggleLocalVideo: () =>
    set((s) => {
      s.localStream?.getVideoTracks().forEach((t) => {
        t.enabled = s.localVideoOff;
      });
      return { localVideoOff: !s.localVideoOff };
    }),

  setIncomingCall: (incomingCall) => set({ incomingCall }),
  setMediaError: (mediaError) => set({ mediaError }),
  setCallFull: (callFull) => set({ callFull }),
  setMinimized: (minimized) => set({ minimized }),
  toggleMinimized: () => set((s) => ({ minimized: !s.minimized })),
  setCallStartedAt: (callStartedAt) => set({ callStartedAt }),

  reset: () => {
    set((s) => {
      s.localStream?.getTracks().forEach((t) => t.stop());
      return { ...initialState };
    });
  },
}));
