import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageOff } from 'lucide-react';

import { cn } from '@/lib/utils';

import { ImageViewerControls } from './image-viewer-controls';
import { ImageViewerToolbar } from './image-viewer-toolbar';
import type { HistogramData, ImageViewerProps } from './types';
import { useImageCanvas } from './use-image-canvas';
import { useImageHistogram } from './use-image-histogram';

// ═══════════════════════════════════════════════════════════════════════════
// IMAGE VIEWER — Canvas-based image viewer with zoom, pan, filters, histogram
// ═══════════════════════════════════════════════════════════════════════════

function HistogramOverlay({ data }: Readonly<{ data: HistogramData }>) {
  const w = 256;
  const h = 80;
  const { max } = data;
  if (max === 0) return null;

  const drawChannel = (values: number[], color: string) => {
    const points = values.map((v, i) => `${i},${h - (v / max) * h}`).join(' ');
    return (
      <polyline
        key={color}
        points={`0,${h} ${points} ${w},${h}`}
        fill={color}
        opacity={0.3}
        stroke={color}
        strokeWidth={0.5}
      />
    );
  };

  return (
    <div className="absolute bottom-2 left-2 rounded-md border border-border/30 glass-popover-dense p-1.5">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block">
        {drawChannel(data.r, '#ef4444')}
        {drawChannel(data.g, '#22c55e')}
        {drawChannel(data.b, '#3b82f6')}
        {drawChannel(data.luminance, '#a1a1aa')}
      </svg>
    </div>
  );
}

export function ImageViewer({
  source,
  className,
  showToolbar = true,
  showHistogram: initialShowHistogram = false,
  initialZoom = 'fit',
  compact = false,
}: Readonly<ImageViewerProps>) {
  const { t } = useTranslation();
  const [showHistogram, setShowHistogram] = useState(initialShowHistogram);
  const [showControls, setShowControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const {
    canvasRef,
    containerRef,
    view,
    filter,
    setFilter,
    imageLoaded,
    imageSize,
    processedData,
    zoomIn,
    zoomOut,
    resetView,
    resetFilters,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  } = useImageCanvas(source, initialZoom);

  const histogram = useImageHistogram(showHistogram ? processedData : null);

  const toggleFullscreen = useCallback(async () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      await wrapperRef.current.requestFullscreen().catch(() => {
        // Non-fatal: the Fullscreen API can reject (user denied / unsupported).
      });
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {
        // Non-fatal: exitFullscreen can reject if no element is fullscreen.
      });
      setIsFullscreen(false);
    }
  }, []);

  const toggleAutoContrast = useCallback(() => {
    setFilter((f) => ({ ...f, autoContrast: !f.autoContrast }));
  }, [setFilter]);

  if (!source) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground',
          className,
        )}
      >
        <ImageOff className="h-8 w-8 opacity-40" />
        <p className="text-xs">{t('imageViewer.noImage')}</p>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className={cn('flex flex-col gap-2', isFullscreen && 'bg-background p-4', className)}
    >
      {showToolbar && (
        <div className="flex items-center justify-between gap-2">
          <ImageViewerToolbar
            zoom={view.zoom}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onResetView={resetView}
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => void toggleFullscreen()}
            showHistogram={showHistogram}
            onToggleHistogram={() => setShowHistogram((v) => !v)}
            showControls={showControls}
            onToggleControls={() => setShowControls((v) => !v)}
            autoContrast={filter.autoContrast}
            onToggleAutoContrast={toggleAutoContrast}
            onResetFilters={resetFilters}
            compact={compact}
          />
          {imageLoaded && (
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {imageSize.width} × {imageSize.height}
            </span>
          )}
        </div>
      )}

      <ImageViewerControls filter={filter} onChange={setFilter} visible={showControls} />

      {/* Canvas container */}
      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- role="application" marks this as a self-managed interactive widget (custom pan/zoom canvas); it intentionally takes keyboard focus + wheel/pointer handlers */}
      <div
        ref={containerRef}
        role="application"
        tabIndex={0}
        className={cn(
          'relative overflow-hidden rounded-lg border border-border/30 bg-black/20',
          isFullscreen ? 'flex-1' : 'min-h-[300px]',
          !imageLoaded && 'flex items-center justify-center',
        )}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: imageLoaded ? 'grab' : 'default' }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
        {showHistogram && histogram && <HistogramOverlay data={histogram} />}
      </div>
      {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
    </div>
  );
}
