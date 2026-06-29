import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useMyContacts, useToggleFavorite } from '../hooks';

// ═══════════════════════════════════════════════════════════════════════════
// CONTACT FAVORITE ACTION — Star toggle for EntityActionsBar
// ═══════════════════════════════════════════════════════════════════════════

export function ContactFavoriteAction({ entityId }: Readonly<{ entityId: number }>) {
  const { t } = useTranslation();
  const { data: contacts } = useMyContacts();
  const toggleFavMutation = useToggleFavorite();

  const isFavorite = contacts?.find((c) => c.id === entityId)?.favorite ?? false;

  const handleToggle = useCallback(async () => {
    await toggleFavMutation.mutateAsync(entityId);
  }, [entityId, toggleFavMutation]);

  const tooltipLabel = isFavorite ? t('common.removeFavorite') : t('common.addFavorite');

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
            <Star
              className={cn(
                'h-4 w-4 transition-colors',
                isFavorite
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-muted-foreground hover:text-yellow-400',
              )}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{tooltipLabel}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
