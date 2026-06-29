// ═══════════════════════════════════════════════════════════════════════════
// IMAGE VIEWER TYPES — Props, filter state, and source types
// ═══════════════════════════════════════════════════════════════════════════

export type ImageSource = File | string | HTMLImageElement;

export interface ImageFilter {
  brightness: number; // 0–200, default 100
  contrast: number; // 0–200, default 100
  gamma: number; // 0.1–3.0, default 1.0
  grayscale: boolean;
  invert: boolean;
  threshold: number | null; // null = off, 0–255 = binary threshold
  autoContrast: boolean;
}

export const DEFAULT_FILTER: ImageFilter = {
  brightness: 100,
  contrast: 100,
  gamma: 1.0,
  grayscale: false,
  invert: false,
  threshold: null,
  autoContrast: false,
};

export interface ImageViewerProps {
  source: ImageSource | null;
  className?: string;
  /** Show/hide the toolbar. Default: true */
  showToolbar?: boolean;
  /** Show/hide the histogram overlay. Default: false */
  showHistogram?: boolean;
  /** Initial zoom level. Default: 'fit' */
  initialZoom?: number | 'fit';
  /** Called when the user closes fullscreen */
  onClose?: () => void;
  /** Compact mode for embedded use (smaller toolbar) */
  compact?: boolean;
}

export interface HistogramData {
  r: number[];
  g: number[];
  b: number[];
  luminance: number[];
  max: number;
}

export interface ViewState {
  zoom: number;
  offsetX: number;
  offsetY: number;
}
