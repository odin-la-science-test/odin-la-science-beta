import { useMemo } from 'react';

import type { HistogramData } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// USE IMAGE HISTOGRAM — Compute R/G/B/luminance histograms from ImageData
// ═══════════════════════════════════════════════════════════════════════════

export function computeHistogram(imageData: ImageData): HistogramData {
  const { data } = imageData;
  const r = new Array<number>(256).fill(0);
  const g = new Array<number>(256).fill(0);
  const b = new Array<number>(256).fill(0);
  const luminance = new Array<number>(256).fill(0);

  for (let i = 0; i < data.length; i += 4) {
    const rv = data[i]!;
    const gv = data[i + 1]!;
    const bv = data[i + 2]!;
    r[rv]!++;
    g[gv]!++;
    b[bv]!++;
    // ITU-R BT.709 luminance
    const lum = Math.round(0.2126 * rv + 0.7152 * gv + 0.0722 * bv);
    luminance[lum]!++;
  }

  const max = Math.max(...r.slice(1, 255), ...g.slice(1, 255), ...b.slice(1, 255));

  return { r, g, b, luminance, max };
}

export function useImageHistogram(imageData: ImageData | null): HistogramData | null {
  return useMemo(() => {
    if (!imageData) return null;
    return computeHistogram(imageData);
  }, [imageData]);
}
