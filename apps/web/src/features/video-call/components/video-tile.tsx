import { useEffect, useRef } from 'react';
import { MicOff, VideoOff } from 'lucide-react';

import { cn } from '@/lib/utils';

interface VideoTileProps {
  readonly stream: MediaStream | null;
  readonly label: string;
  readonly muted?: boolean;
  readonly videoOff?: boolean;
  readonly isLocal?: boolean;
  readonly className?: string;
}

export function VideoTile({ stream, label, muted, videoOff, isLocal, className }: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-xl bg-muted/60',
        className,
      )}
    >
      {!videoOff && stream ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption -- live WebRTC peer streams carry no prerecorded caption track; WCAG 2.2 SC 1.2.2 (Captions - Prerecorded) does not apply to real-time streams, and an empty <track> is non-functional
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal ?? muted}
          // Mirror the local self-tile selfie-style (standard WebRTC convention,
          // e.g. Azure ACS / AppRTC); remote tiles stay un-mirrored. (#633)
          className={cn('h-full w-full object-cover', isLocal && '-scale-x-100')}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-2xl font-semibold text-muted-foreground">
            {label.charAt(0).toUpperCase()}
          </div>
        </div>
      )}

      {/* Overlay badges */}
      <div className="absolute bottom-2 left-2 flex items-center gap-1">
        <span className="rounded bg-black/50 px-1.5 py-0.5 text-xs text-white">{label}</span>
        {muted && (
          <span className="rounded bg-black/50 p-0.5">
            <MicOff className="h-3 w-3 text-white" />
          </span>
        )}
        {videoOff && (
          <span className="rounded bg-black/50 p-0.5">
            <VideoOff className="h-3 w-3 text-white" />
          </span>
        )}
      </div>
    </div>
  );
}
