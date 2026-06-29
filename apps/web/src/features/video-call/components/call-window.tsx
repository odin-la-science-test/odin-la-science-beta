import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Maximize2, Mic, MicOff, Minimize2, PhoneOff, Video, VideoOff } from 'lucide-react';

import { Button } from '@/components/ui';
import { formatUserName } from '@/lib/format';
import { useAuthStore } from '@/stores';

import { useUserName } from '../hooks/use-user-name';
import { useVideoCallStore } from '../stores/video-call-store';
import type { RemotePeer } from '../types';
import { VideoTile } from './video-tile';

function RemoteTile({ peer }: { readonly peer: RemotePeer }) {
  const name = useUserName(peer.userId);
  return (
    <VideoTile
      key={peer.peerId}
      stream={peer.stream}
      label={name}
      muted={peer.audioMuted}
      videoOff={peer.videoOff}
    />
  );
}

/** Live mm:ss call duration — a continuously-changing cue that the call is active *now*. */
function useCallDuration(): string {
  const callStartedAt = useVideoCallStore((s) => s.callStartedAt);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (!callStartedAt) return '0:00';
  const secs = Math.max(0, Math.floor((now - callStartedAt) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface CallWindowProps {
  readonly onEnd: () => void;
  readonly onToggleAudio: () => void;
  readonly onToggleVideo: () => void;
}

// Active-call overlay. Mounted via the module `globalOverlay` field (CallProvider) so it
// survives in-app navigation. Two states per AgDR-0229/LOCAL-0035 (non-blocking global
// overlay, >=2 redundant indicators, obvious exit): expanded (fullscreen) and a minimized
// corner PiP card that leaves the shell interactive. Hang-up is always visible and is the
// only way to end the call; minimize/maximize is user-initiated, never forced on navigation.
export function CallWindow({ onEnd, onToggleAudio, onToggleVideo }: CallWindowProps) {
  const { t } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const { localStream, remotePeers, localAudioMuted, localVideoOff, minimized } =
    useVideoCallStore();
  const toggleMinimized = useVideoCallStore((s) => s.toggleMinimized);
  const callStartedAt = useVideoCallStore((s) => s.callStartedAt);
  const setCallStartedAt = useVideoCallStore((s) => s.setCallStartedAt);
  const duration = useCallDuration();
  const expandedRef = useRef<HTMLDivElement>(null);

  // Stamp the call start once, when the overlay first becomes active.
  useEffect(() => {
    if (!callStartedAt) setCallStartedAt(Date.now());
  }, [callStartedAt, setCallStartedAt]);

  // WCAG 2.2 SC 2.4.11 (Focus Not Obscured): the EXPANDED state is `fixed
  // inset-0` and fully covers the shell, so Tabbing past the call controls would
  // move focus onto shell elements hidden under the opaque overlay. Confine Tab
  // within the overlay while expanded. The minimized PiP keeps the shell visible
  // and intentionally interactive (AgDR-0229/LOCAL-0035), so it is NOT trapped.
  useEffect(() => {
    if (minimized) return;
    const root = expandedRef.current;
    if (!root) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const focusable = root.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      // Shift+Tab off the first control wraps to the last; forward-Tab off the
      // last control — or any focus that has escaped into the obscured shell —
      // wraps back to the first. Either way focus never reaches the hidden shell.
      const escaped = active instanceof Node && !root.contains(active);
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if ((!e.shiftKey && active === last) || escaped) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [minimized]);

  const localLabel = currentUser ? formatUserName(currentUser) : t('videoCall.you');

  // Screen-reader live region — carried into both states (AgDR-0229 non-visual indicator).
  const liveRegion = (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {localAudioMuted ? t('videoCall.mutedAnnouncement') : t('videoCall.unmutedAnnouncement')}{' '}
      {localVideoOff ? t('videoCall.cameraOffAnnouncement') : t('videoCall.cameraOnAnnouncement')}
    </div>
  );

  // Shared mute / camera / hang-up controls, sized per state. Hang-up is always present.
  const controls = (iconClass: string, btnClass: string) => (
    <>
      <Button
        variant={localAudioMuted ? 'destructive' : 'secondary'}
        size="icon"
        className={`rounded-full ${btnClass}`}
        onClick={onToggleAudio}
        aria-pressed={localAudioMuted}
        aria-label={localAudioMuted ? t('videoCall.unmute') : t('videoCall.mute')}
      >
        {localAudioMuted ? <MicOff className={iconClass} /> : <Mic className={iconClass} />}
      </Button>
      <Button
        variant={localVideoOff ? 'destructive' : 'secondary'}
        size="icon"
        className={`rounded-full ${btnClass}`}
        onClick={onToggleVideo}
        aria-pressed={localVideoOff}
        aria-label={localVideoOff ? t('videoCall.cameraOn') : t('videoCall.cameraOff')}
      >
        {localVideoOff ? <VideoOff className={iconClass} /> : <Video className={iconClass} />}
      </Button>
      <Button
        variant="destructive"
        size="icon"
        className={`rounded-full ${btnClass}`}
        onClick={onEnd}
        aria-label={t('videoCall.end')}
      >
        <PhoneOff className={iconClass} />
      </Button>
    </>
  );

  // ── Minimized: a non-blocking corner PiP card (shell stays interactive beneath). ──
  if (minimized) {
    return (
      <div className="fixed right-4 bottom-4 z-50 flex w-72 flex-col overflow-hidden rounded-xl border border-border/40 bg-background shadow-2xl">
        {liveRegion}
        <div className="flex items-center justify-between gap-2 border-b border-border/30 px-3 py-1.5">
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium">
            <span
              className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-green-500"
              aria-hidden="true"
            />
            <span className="truncate">{`${t('videoCall.inCall')} · ${duration}`}</span>
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={toggleMinimized}
            aria-label={t('videoCall.maximize')}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="aspect-video w-full bg-muted">
          <VideoTile
            stream={localStream}
            label={localLabel}
            muted={localAudioMuted}
            videoOff={localVideoOff}
            isLocal
          />
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-border/30 py-2">
          {controls('h-4 w-4', 'h-9 w-9')}
        </div>
      </div>
    );
  }

  // ── Expanded: fullscreen call (with a minimize affordance + live duration). ──
  const participantCount = remotePeers.length + 1;
  let gridCols: string;
  if (participantCount === 1) gridCols = 'grid-cols-1';
  else if (participantCount <= 4) gridCols = 'grid-cols-2';
  else gridCols = 'grid-cols-3';

  return (
    <div ref={expandedRef} className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Top bar — live duration + minimize (keeps the shell usable while in a call) */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/30 px-4 py-2">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" aria-hidden="true" />
          {`${t('videoCall.inCall')} · ${duration}`}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleMinimized}
          aria-label={t('videoCall.minimize')}
        >
          <Minimize2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Video grid */}
      <div className={`grid flex-1 gap-2 p-4 ${gridCols}`}>
        <VideoTile
          stream={localStream}
          label={localLabel}
          muted={localAudioMuted}
          videoOff={localVideoOff}
          isLocal
        />
        {remotePeers.map((peer) => (
          <RemoteTile key={peer.peerId} peer={peer} />
        ))}
      </div>

      {/* Controls bar */}
      <div className="flex shrink-0 items-center justify-center gap-4 border-t border-border/30 bg-background/80 py-4">
        {liveRegion}
        {controls('h-5 w-5', 'h-12 w-12')}
      </div>
    </div>
  );
}
