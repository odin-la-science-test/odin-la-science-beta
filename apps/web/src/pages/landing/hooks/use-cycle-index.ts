import { useEffect, useState } from 'react';

/** Cycles 0 → count-1, advancing every intervalMs ms. */
export function useCycleIndex(count: number, intervalMs: number, enabled = true): number {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    // Frozen on index 0 when disabled (prefers-reduced-motion, #347).
    if (!enabled) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), intervalMs);
    return () => clearInterval(id);
  }, [count, intervalMs, enabled]);
  return index;
}
