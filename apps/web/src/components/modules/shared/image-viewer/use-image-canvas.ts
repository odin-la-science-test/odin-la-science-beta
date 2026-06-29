import { useCallback, useEffect, useRef, useState } from 'react';

import type { ImageFilter, ImageSource, ViewState } from './types';
import { DEFAULT_FILTER } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// USE IMAGE CANVAS — Load image, manage zoom/pan, apply pixel-level filters
// ═══════════════════════════════════════════════════════════════════════════

function loadImageSource(source: ImageSource): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (source instanceof HTMLImageElement) {
      if (source.complete) return resolve(source);
      source.onload = () => resolve(source);
      source.onerror = () => reject(new Error('Image load failed'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    if (source instanceof File) {
      const url = URL.createObjectURL(source);
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Image load failed'));
      };
      img.src = url;
    } else {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = source;
    }
  });
}

/** Apply brightness/contrast/gamma + filters to pixel data in place */
function applyFilters(
  data: Uint8ClampedArray,
  filter: ImageFilter,
  autoMin: number,
  autoMax: number,
) {
  const { brightness, contrast, gamma, grayscale, invert, threshold, autoContrast } = filter;
  const bFactor = brightness / 100;
  const cFactor = (contrast / 100 - 0.5) * 2; // -1 to +1
  const cMul = 1 + cFactor;
  const gammaInv = 1 / gamma;
  const autoRange = autoMax - autoMin || 1;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i]!,
      g = data[i + 1]!,
      b = data[i + 2]!;

    // Auto-contrast: stretch histogram
    if (autoContrast) {
      r = ((r - autoMin) / autoRange) * 255;
      g = ((g - autoMin) / autoRange) * 255;
      b = ((b - autoMin) / autoRange) * 255;
    }

    // Brightness
    r *= bFactor;
    g *= bFactor;
    b *= bFactor;

    // Contrast (centered on 128)
    r = (r - 128) * cMul + 128;
    g = (g - 128) * cMul + 128;
    b = (b - 128) * cMul + 128;

    // Gamma
    if (gamma !== 1.0) {
      r = 255 * Math.pow(Math.max(0, r / 255), gammaInv);
      g = 255 * Math.pow(Math.max(0, g / 255), gammaInv);
      b = 255 * Math.pow(Math.max(0, b / 255), gammaInv);
    }

    // Clamp
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    // Grayscale
    if (grayscale) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = g = b = lum;
    }

    // Invert
    if (invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    // Threshold
    if (threshold !== null) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = g = b = lum >= threshold ? 255 : 0;
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
}

/** Find min/max luminance for auto-contrast */
function findMinMax(data: Uint8ClampedArray): [number, number] {
  let min = 255,
    max = 0;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!);
    if (lum < min) min = lum;
    if (lum > max) max = lum;
  }
  return [min, max];
}

export function useImageCanvas(source: ImageSource | null, initialZoom: number | 'fit' = 'fit') {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 });

  const [view, setView] = useState<ViewState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [filter, setFilter] = useState<ImageFilter>(DEFAULT_FILTER);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [processedData, setProcessedData] = useState<ImageData | null>(null);

  // Load image when source changes
  useEffect(() => {
    if (!source) {
      imageRef.current = null;
      return;
    }
    let cancelled = false;
    loadImageSource(source)
      .then((img) => {
        if (cancelled) return;
        imageRef.current = img;
        setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
        setImageLoaded(true);
        setFilter(DEFAULT_FILTER);

        // Fit to container
        if (initialZoom === 'fit' && containerRef.current) {
          const { clientWidth, clientHeight } = containerRef.current;
          const fitZoom = Math.min(
            clientWidth / img.naturalWidth,
            clientHeight / img.naturalHeight,
            1,
          );
          setView({ zoom: fitZoom, offsetX: 0, offsetY: 0 });
        } else if (typeof initialZoom === 'number') {
          setView({ zoom: initialZoom, offsetX: 0, offsetY: 0 });
        }
      })
      .catch(() => {
        if (!cancelled) setImageLoaded(false);
      });
    return () => {
      cancelled = true;
      // Reset on source change — deferred to avoid sync setState in effect
      imageRef.current = null;
      setImageLoaded(false);
      setImageSize({ width: 0, height: 0 });
    };
  }, [source, initialZoom]);

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !imageLoaded) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Work on offscreen canvas to get original pixels
    const offscreen = document.createElement('canvas');
    offscreen.width = img.naturalWidth;
    offscreen.height = img.naturalHeight;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true })!;
    offCtx.drawImage(img, 0, 0);
    const imageData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);

    // Auto-contrast min/max from original data
    const [autoMin, autoMax] = filter.autoContrast ? findMinMax(imageData.data) : [0, 255];

    // Apply filters
    applyFilters(imageData.data, filter, autoMin, autoMax);
    offCtx.putImageData(imageData, 0, 0);

    // Store processed data for histogram (deferred to avoid sync setState in effect)
    const processed = new ImageData(
      new Uint8ClampedArray(imageData.data),
      imageData.width,
      imageData.height,
    );
    queueMicrotask(() => setProcessedData(processed));

    // Draw to visible canvas with zoom/pan
    const container = containerRef.current;
    if (container) {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();

    const cx = canvas.width / 2 + view.offsetX;
    const cy = canvas.height / 2 + view.offsetY;
    const w = img.naturalWidth * view.zoom;
    const h = img.naturalHeight * view.zoom;

    ctx.drawImage(offscreen, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
  }, [imageLoaded, filter, view]);

  // Zoom handlers
  const zoomIn = useCallback(
    () => setView((v) => ({ ...v, zoom: Math.min(v.zoom * 1.25, 10) })),
    [],
  );
  const zoomOut = useCallback(
    () => setView((v) => ({ ...v, zoom: Math.max(v.zoom / 1.25, 0.05) })),
    [],
  );
  const resetView = useCallback(() => {
    const img = imageRef.current;
    const container = containerRef.current;
    if (!img || !container) return;
    const fitZoom = Math.min(
      container.clientWidth / img.naturalWidth,
      container.clientHeight / img.naturalHeight,
      1,
    );
    setView({ zoom: fitZoom, offsetX: 0, offsetY: 0 });
  }, []);

  // Wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    setView((v) => ({ ...v, zoom: Math.max(0.05, Math.min(10, v.zoom * factor)) }));
  }, []);

  // Pan handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setView((v) => ({ ...v, offsetX: v.offsetX + dx, offsetY: v.offsetY + dy }));
  }, []);

  const handleMouseUp = useCallback(() => {
    dragRef.current.dragging = false;
  }, []);

  const resetFilters = useCallback(() => setFilter(DEFAULT_FILTER), []);

  return {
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
  };
}
