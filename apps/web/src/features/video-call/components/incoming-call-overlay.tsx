import { useTranslation } from 'react-i18next';
import { Phone, PhoneOff } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';

import type { IncomingCallInfo } from '../types';

interface IncomingCallOverlayProps {
  readonly call: IncomingCallInfo;
  readonly onAccept: () => void;
  readonly onReject: () => void;
}

// Incoming-call prompt — a focused, system-initiated, must-ack task, so it routes
// through the governed Modal (AgDR-0229/LOCAL-0035) instead of a hand-rolled native
// <dialog> + manual focus-trap. The Dialog supplies focus management, ARIA wiring,
// top-layer containment and Classic/Mobile adaptation. Dismiss (Esc / click-away) = reject.
export function IncomingCallOverlay({ call, onAccept, onReject }: IncomingCallOverlayProps) {
  const { t } = useTranslation();

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onReject();
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--module-accent)]/20 text-sm font-semibold text-[var(--module-accent)]">
              {call.callerName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 text-left">
              <DialogTitle className="truncate text-sm">{call.callerName}</DialogTitle>
              <DialogDescription>{t('videoCall.incoming')}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex gap-3">
          <Button variant="destructive" className="flex-1 gap-2" onClick={onReject}>
            <PhoneOff className="h-4 w-4" />
            {t('videoCall.reject')}
          </Button>
          <Button variant="success" className="flex-1 gap-2" onClick={onAccept}>
            <Phone className="h-4 w-4" />
            {t('videoCall.accept')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
