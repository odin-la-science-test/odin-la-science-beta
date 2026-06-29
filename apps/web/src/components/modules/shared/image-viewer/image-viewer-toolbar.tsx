import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Contrast,
  Maximize,
  Maximize2,
  Minimize,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// IMAGE VIEWER TOOLBAR — Zoom, fullscreen, histogram, controls toggles
// ═══════════════════════════════════════════════════════════════════════════

interface ImageViewerToolbarProps {
  readonly zoom: number;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onResetView: () => void;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly showHistogram: boolean;
  readonly onToggleHistogram: () => void;
  readonly showControls: boolean;
  readonly onToggleControls: () => void;
  readonly autoContrast: boolean;
  readonly onToggleAutoContrast: () => void;
  readonly onResetFilters: () => void;
  readonly compact?: boolean;
}

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
  active,
  className,
}: Readonly<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  active?: boolean;
  className?: string;
}>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClick}
          className={cn(
            'h-7 w-7 rounded-md transition-colors',
            active
              ? 'bg-[var(--module-accent)]/10 text-[var(--module-accent)]'
              : 'text-muted-foreground/70 hover:bg-muted/50 hover:text-foreground',
            className,
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

export function ImageViewerToolbar({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
  showHistogram,
  onToggleHistogram,
  showControls,
  onToggleControls,
  autoContrast,
  onToggleAutoContrast,
  onResetFilters,
  compact,
}: ImageViewerToolbarProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'flex items-center gap-0.5 rounded-lg px-2 py-1',
        'border border-border/30 glass-popover-dense',
      )}
    >
      {/* Zoom controls */}
      <ToolbarButton icon={ZoomOut} label={t('imageViewer.zoomOut')} onClick={onZoomOut} />
      <span className="w-10 text-center text-[10px] text-muted-foreground tabular-nums">
        {Math.round(zoom * 100)}%
      </span>
      <ToolbarButton icon={ZoomIn} label={t('imageViewer.zoomIn')} onClick={onZoomIn} />
      <ToolbarButton icon={Maximize2} label={t('imageViewer.resetZoom')} onClick={onResetView} />

      {!compact && (
        <>
          <div className="mx-1 h-4 w-px bg-border/30" />

          {/* Filters */}
          <ToolbarButton
            icon={Contrast}
            label={t('imageViewer.autoContrast')}
            onClick={onToggleAutoContrast}
            active={autoContrast}
          />
          <ToolbarButton
            icon={SlidersHorizontal}
            label={t('imageViewer.toggleControls')}
            onClick={onToggleControls}
            active={showControls}
          />
          <ToolbarButton
            icon={BarChart3}
            label={t('imageViewer.toggleHistogram')}
            onClick={onToggleHistogram}
            active={showHistogram}
          />
          <ToolbarButton
            icon={RotateCcw}
            label={t('imageViewer.resetFilters')}
            onClick={onResetFilters}
          />
        </>
      )}

      <div className="mx-1 h-4 w-px bg-border/30" />

      {/* Fullscreen */}
      <ToolbarButton
        icon={isFullscreen ? Minimize : Maximize}
        label={isFullscreen ? t('imageViewer.exitFullscreen') : t('imageViewer.fullscreen')}
        onClick={onToggleFullscreen}
      />
    </div>
  );
}
