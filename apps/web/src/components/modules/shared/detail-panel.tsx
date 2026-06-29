import { type ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { type LucideIcon, X } from 'lucide-react';

import { useEditorGroupId } from '@/components/common/editor-group-context';
import { Button } from '@/components/ui';
import { useDensity } from '@/hooks';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { cn } from '@/lib/utils';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

// Re-export sub-components so all previous imports from this file keep working
export { DetailPanelContent, DetailSection } from './detail-content';
export type { ApiCodeItem, BooleanValueRowProps } from './detail-row';
export { BooleanValueRow, DetailCodeList, DetailRow, DetailTags } from './detail-row';

// ═══════════════════════════════════════════════════════════════════════════
// DETAIL PANEL - Item detail view
//
// Desktop (lg+): renders via portal into the SecondarySidebar at shell level.
//                No overlay, no absolute positioning — a true side panel.
// Mobile (<lg):  slide-in overlay panel from the right (original behaviour).
// ═══════════════════════════════════════════════════════════════════════════

interface DetailPanelProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: LucideIcon;
  readonly badge?: ReactNode;
  readonly children: ReactNode;
  readonly actions?: ReactNode;
  readonly className?: string;
}

export function DetailPanel({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  badge,
  children,
  actions,
  className,
}: DetailPanelProps) {
  const { t } = useTranslation();
  const d = useDensity();
  const editorGroupId = useEditorGroupId();
  // Portal target is now resolved from panel-registry-store by matching any detail panel for this group
  const portalTarget = usePanelRegistryStore((s) => {
    const targets = s.portalTargets;
    // Find the first detail panel that has a portal target for this editor group
    for (const panelId of Object.keys(targets)) {
      const panelTargets = targets[panelId];
      if (panelId.endsWith('-detail') && panelTargets?.[editorGroupId]) {
        return panelTargets[editorGroupId];
      }
    }
    return null;
  });
  const isDesktop = useIsDesktop();

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Shared inner content for mobile (header with close button + body + actions)
  const panelContentMobile = (
    <>
      {/* Header with close button — mobile only */}
      <div
        className={cn(
          'flex items-start justify-between gap-4 border-b border-border/50',
          d.detailPadding,
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          {Icon && (
            <div className="shrink-0 rounded-lg bg-primary/10 p-2">
              <Icon className="h-5 w-5 text-primary" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-lg font-semibold">{title}</h2>
              {badge}
            </div>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label={t('common.close')}
          className="shrink-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Content */}
      <div className={cn('flex-1 overflow-y-auto', d.detailPadding)}>{children}</div>

      {/* Actions */}
      {actions && (
        <div className={cn('@container border-t border-border/50 bg-muted/20', d.detailPadding)}>
          {actions}
        </div>
      )}
    </>
  );

  // Shared inner content for desktop (no close button — zone header X handles it)
  const panelContentDesktop = (
    <>
      {/* Compact header — title + badge */}
      <div className={cn('flex items-center gap-2 border-b border-border/50 px-3 py-2')}>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
        {badge}
      </div>
      {subtitle && (
        <div className="border-b border-border/20 bg-muted/20 px-3 py-1">
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
      )}

      {/* Content */}
      <div className={cn('flex-1 overflow-y-auto', d.detailPadding)}>{children}</div>

      {/* Actions */}
      {actions && (
        <div className={cn('@container border-t border-border/50 bg-muted/20', d.detailPadding)}>
          {actions}
        </div>
      )}
    </>
  );

  // ── Mobile overlay target (must be before any conditional returns) ──
  const mobileOverlayTarget = usePanelRegistryStore((s) => s.mobileOverlayTarget);

  // ── Desktop: render into SecondarySidebar via portal ──
  if (isDesktop && portalTarget && isOpen) {
    return createPortal(
      <div
        data-tour="detail-panel"
        className={cn('flex h-full flex-col overflow-hidden', className)}
      >
        {panelContentDesktop}
      </div>,
      portalTarget,
    );
  }

  // ── Mobile: render into shell-managed mobile overlay via portal ──
  if (mobileOverlayTarget && isOpen) {
    return createPortal(
      <div
        data-tour="detail-panel"
        className={cn('flex h-full flex-col overflow-hidden', className)}
      >
        {panelContentMobile}
      </div>,
      mobileOverlayTarget,
    );
  }

  // Fallback: no portal target available (shouldn't happen in normal flow)
  return null;
}
