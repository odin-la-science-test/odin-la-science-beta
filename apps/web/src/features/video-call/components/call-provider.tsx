import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { toast } from '@/hooks';

import { useVideoCall } from '../hooks/use-video-call';
import { CallWindow } from './call-window';
import { IncomingCallOverlay } from './incoming-call-overlay';

const MEDIA_ERROR_KEYS = {
  'not-found': 'videoCall.mediaErrorNotFound',
  'not-allowed': 'videoCall.mediaErrorPermission',
  'not-readable': 'videoCall.mediaErrorInUse',
  generic: 'videoCall.mediaErrorGeneric',
} as const;

/**
 * Mounts the global video call UI (overlays) outside any specific page.
 * Rendered once inside AppShell so it persists across navigation.
 */
export function CallProvider() {
  const { t } = useTranslation();
  const {
    status,
    incomingCall,
    mediaError,
    clearMediaError,
    callFull,
    clearCallFull,
    joinCall,
    endCall,
    rejectCall,
    toggleAudio,
    toggleVideo,
  } = useVideoCall();

  useEffect(() => {
    if (mediaError) {
      toast({ title: t(MEDIA_ERROR_KEYS[mediaError]), variant: 'destructive' });
      setTimeout(clearMediaError, 0);
    }
  }, [mediaError, clearMediaError, t]);

  // Mesh cap reached (AgDR-LOCAL-0014, issue #298) — a 5th participant was refused.
  useEffect(() => {
    if (callFull) {
      toast({ title: t('videoCall.callFull'), variant: 'destructive' });
      setTimeout(clearCallFull, 0);
    }
  }, [callFull, clearCallFull, t]);

  if (status === 'active') {
    return <CallWindow onEnd={endCall} onToggleAudio={toggleAudio} onToggleVideo={toggleVideo} />;
  }

  if (incomingCall) {
    return (
      <IncomingCallOverlay
        call={incomingCall}
        onAccept={() => void joinCall(incomingCall.roomId)}
        onReject={() => rejectCall(incomingCall.roomId)}
      />
    );
  }

  return null;
}
