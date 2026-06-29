import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';
import { useIsFavorite, useToggleFavorite } from '@/features/favorites';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// FAVORITE BUTTON — Reusable star toggle for any module entity
// ═══════════════════════════════════════════════════════════════════════════

interface FavoriteButtonProps {
  readonly moduleId: string;
  readonly entityId: string | number;
  readonly label: string;
  readonly route: string;
  readonly className?: string;
}

export function FavoriteButton({
  moduleId,
  entityId,
  label,
  route,
  className,
}: FavoriteButtonProps) {
  const { t } = useTranslation();
  const isFavorite = useIsFavorite(moduleId, entityId);
  const { toggle } = useToggleFavorite();

  const handleToggle = useCallback(() => {
    toggle({ moduleId, entityId, label, route }, isFavorite);
  }, [isFavorite, moduleId, entityId, label, route, toggle]);

  const tooltipLabel = isFavorite ? t('common.removeFavorite') : t('common.addFavorite');

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleToggle}
            className={cn('h-8 w-8', className)}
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
