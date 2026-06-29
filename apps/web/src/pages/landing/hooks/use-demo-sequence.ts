import { useEffect, useState } from 'react';

// Cycles through steps with individual durations — feels like a scripted demo,
// not a metronome loop.
export function useDemoSequence(durations: readonly number[], enabled = true): number {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    // Frozen on the first step when disabled (prefers-reduced-motion, #343).
    if (!enabled) return;
    const ms = durations[idx] ?? 2000;
    const t = setTimeout(() => setIdx((i) => (i + 1) % durations.length), ms);
    return () => clearTimeout(t);
  }, [idx, durations, enabled]);

  return idx;
}
