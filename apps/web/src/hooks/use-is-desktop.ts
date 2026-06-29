import { useEffect, useState } from 'react';

/**
 * Tailwind `lg` breakpoint in pixels (desktop boundary).
 * Single source of truth — do NOT re-inline `(min-width: 1024px)` in components.
 */
export const DESKTOP_MIN_WIDTH = 1024;
const DESKTOP_MEDIA_QUERY = `(min-width: ${DESKTOP_MIN_WIDTH}px)`;

/**
 * Track whether the viewport is at or above the desktop (`lg`) breakpoint,
 * reacting to viewport changes via a `matchMedia` listener. SSR-safe (defaults
 * to `false` when `window` is unavailable).
 *
 * Replaces the hand-rolled `matchMedia('(min-width: 1024px)')` effect that was
 * duplicated across the detail panel, collection-settings dialog and shell.
 */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(DESKTOP_MEDIA_QUERY).matches,
  );

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isDesktop;
}
