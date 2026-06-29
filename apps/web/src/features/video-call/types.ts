// ═══════════════════════════════════════════════════════════════════════════
// VIDEO CALL TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type CallStatus = 'idle' | 'incoming' | 'outgoing' | 'active';

export interface IncomingCallInfo {
  roomId: string;
  conversationId: number;
  callerId: number;
  callerName: string;
}

export interface RemotePeer {
  peerId: string; // socket ID
  userId: number;
  stream: MediaStream | null;
  audioMuted: boolean;
  videoOff: boolean;
}

export interface ExistingPeer {
  peerId: string;
  userId: number;
}

// Events received from server
export type CallIncomingEvent = IncomingCallInfo;
export interface CallPeerJoinedEvent {
  roomId: string;
  peerId: string;
  userId: number;
}
export interface CallPeerLeftEvent {
  peerId: string;
}
export interface CallOfferEvent {
  from: string;
  userId: number;
  sdp: RTCSessionDescriptionInit;
}
export interface CallAnswerEvent {
  from: string;
  sdp: RTCSessionDescriptionInit;
}
export interface CallIceEvent {
  from: string;
  candidate: RTCIceCandidateInit;
}
export interface CallExistingPeersEvent {
  peers: ExistingPeer[];
}
export interface CallPeerMuteEvent {
  peerId: string;
  audioMuted: boolean;
}
export interface CallRejectedEvent {
  userId: number;
}
