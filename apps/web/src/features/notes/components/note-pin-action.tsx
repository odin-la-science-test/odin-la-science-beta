import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Pin } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useMyNotes, useTogglePin } from '../hooks';

// ═══════════════════════════════════════════════════════════════════════════
// NOTE PIN ACTION — Pin toggle for EntityActionsBar
// ═══════════════════════════════════════════════════════════════════════════

export function NotePinAction({ entityId }: Readonly<{ entityId: number }>) {
  const { t } = useTranslation();
  const { data: notes } = useMyNotes();
  const togglePinMutation = useTogglePin();

  const isPinned = notes?.find((n) => n.id === entityId)?.pinned ?? false;

  const handleToggle = useCallback(async () => {
    await togglePinMutation.mutateAsync(entityId);
  }, [entityId, togglePinMutation]);

  const tooltipLabel = isPinned ? t('notes.unpin') : t('notes.pin');

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void handleToggle()}
            className="h-8 w-8"
            aria-label={tooltipLabel}
          >
            <Pin
              className={cn(
                'h-4 w-4 transition-colors',
                isPinned
                  ? 'fill-[var(--module-accent)] text-[var(--module-accent)]'
                  : 'text-muted-foreground hover:text-[var(--module-accent)]',
              )}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{tooltipLabel}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
