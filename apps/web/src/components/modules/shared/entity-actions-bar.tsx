import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Library, ShieldCheck, StickyNote } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';

import { ActivityPanel } from './activity-panel';
import { AddToSignetDialog } from './add-to-signet-dialog';
import { AnnotationPanel } from './annotation-panel';
import { FavoriteButton } from './favorite-button';

// ═══════════════════════════════════════════════════════════════════════════
// ENTITY ACTIONS BAR — Compact action row for detail panel header
// ═══════════════════════════════════════════════════════════════════════════

interface EntityActionsBarProps {
  entityId: number;
  annotations?: { entityType: string };
  activity?: { entityType: string };
  signets?: { moduleId: string };
  favorite?: { moduleId: string; label: string; route: string };
  renderFavoriteAction?: (props: { entityId: number }) => ReactNode;
}

export function EntityActionsBar({
  entityId,
  annotations,
  activity,
  signets,
  favorite,
  renderFavoriteAction,
}: Readonly<EntityActionsBarProps>) {
  const { t } = useTranslation();
  const [annotationsOpen, setAnnotationsOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);

  return (
    <div>
      {/* Action buttons */}
      <div className="flex items-center gap-1 border-b border-border/30 px-2 py-1">
        {/* Annotations toggle */}
        {annotations && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setAnnotationsOpen((prev) => !prev)}
                  className="h-8 w-8"
                  aria-label={t('entityActions.annotations')}
                  aria-expanded={annotationsOpen}
                >
                  <StickyNote className="h-4 w-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('entityActions.annotations')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        {/* Signets dialog — pass a plain Button; AddToSignetDialog owns the
            Tooltip so the DialogTrigger asChild Slot lands on the Button itself
            (a TooltipProvider wrapper here swallowed the dialog open handler). */}
        {signets && (
          <AddToSignetDialog
            moduleId={signets.moduleId}
            entityId={entityId}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label={t('entityActions.addToSignet')}
              >
                <Library className="h-4 w-4 text-muted-foreground" />
              </Button>
            }
          />
        )}

        {/* Audit trail toggle (display label "Audit trail"; internal slug stays `activity`) */}
        {activity && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setActivityOpen((prev) => !prev)}
                  className="h-8 w-8"
                  aria-label={t('entityActions.auditTrail', { defaultValue: 'Audit trail' })}
                  aria-expanded={activityOpen}
                >
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t('entityActions.auditTrail', { defaultValue: 'Audit trail' })}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        {/* Favorite (custom render or store-based) */}
        {renderFavoriteAction
          ? renderFavoriteAction({ entityId })
          : favorite && (
              <FavoriteButton
                moduleId={favorite.moduleId}
                entityId={entityId}
                label={favorite.label}
                route={favorite.route}
              />
            )}
      </div>

      {/* Annotation panel (expandable) */}
      {annotations && annotationsOpen && (
        <AnnotationPanel
          entityType={annotations.entityType}
          entityId={entityId}
          onClose={() => setAnnotationsOpen(false)}
        />
      )}

      {/* Activity (audit-trail) panel (expandable) */}
      {activity && activityOpen && (
        <ActivityPanel
          entityType={activity.entityType}
          entityId={entityId}
          onClose={() => setActivityOpen(false)}
        />
      )}
    </div>
  );
}
