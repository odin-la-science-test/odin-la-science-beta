import { useCallback, useEffect, useRef, useState } from 'react';

interface UseFullpageScrollOptions {
  duration?: number;
}

/**
 * Fullpage scroll hook — snaps by data-section on all devices.
 */
export function useFullpageScroll(
  containerRef: React.RefObject<HTMLDivElement | null>,
  { duration = 500 }: UseFullpageScrollOptions = {},
) {
  const isAnimating = useRef(false);
  const speedMultiplier = useRef(1);
  const pendingNext = useRef<'up' | 'down' | null>(null);
  const currentIndex = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const getStops = useCallback(() => {
    const container = containerRef.current;
    if (!container) return [];
    return Array.from(container.querySelectorAll<HTMLElement>('[data-section]'));
  }, [containerRef]);

  const getTotalStops = useCallback(() => getStops().length, [getStops]);

  const getTargetScroll = useCallback(
    (index: number, stop: HTMLElement, container: HTMLElement) => {
      if (index === 0) return 0;
      const target = stop.offsetTop;
      return Math.max(0, Math.min(target, container.scrollHeight - container.clientHeight));
    },
    [],
  );

  const scrollToIndexRef = useRef<(index: number) => void>(() => undefined);

  const scrollToIndex = useCallback(
    (index: number) => {
      const stops = getStops();
      const container = containerRef.current;
      if (!container || index < 0 || index >= stops.length) return;

      if (isAnimating.current) {
        speedMultiplier.current = 1.5;
        pendingNext.current = index > currentIndex.current ? 'down' : 'up';
        return;
      }

      isAnimating.current = true;
      speedMultiplier.current = 1;
      pendingNext.current = null;
      currentIndex.current = index;
      setActiveIndex(index);
      // Mark the snap transition: heavy per-frame effects (backdrop-filter)
      // are suspended via CSS while this class is present, then restored at rest.
      container.classList.add('is-snapping');

      const targetTop = getTargetScroll(index, stops[index]!, container);
      const start = container.scrollTop;
      const distance = targetTop - start;

      if (Math.abs(distance) < 1) {
        isAnimating.current = false;
        container.classList.remove('is-snapping');
        return;
      }

      const startTime = performance.now();

      function easeInOutCubic(t: number): number {
        return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      }

      function animate(now: number) {
        const effectiveDuration = duration / speedMultiplier.current;
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / effectiveDuration, 1);
        const eased = easeInOutCubic(progress);

        container!.scrollTop = start + distance * eased;

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          isAnimating.current = false;
          if (pendingNext.current) {
            const dir = pendingNext.current;
            pendingNext.current = null;
            if (dir === 'down') scrollToIndexRef.current(currentIndex.current + 1);
            else scrollToIndexRef.current(currentIndex.current - 1);
          } else {
            container!.classList.remove('is-snapping');
          }
        }
      }

      requestAnimationFrame(animate);
    },
    [containerRef, getStops, getTargetScroll, duration],
  );

  // Keep ref in sync for recursive calls from animation frames
  useEffect(() => {
    scrollToIndexRef.current = scrollToIndex;
  }, [scrollToIndex]);


  // Input handlers (free scroll enabled)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Home') {
        e.preventDefault();
        scrollToIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToIndex(getStops().length - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [containerRef, scrollToIndex, getStops]);

  // Trigger animations when elements become visible
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { root: container, threshold: 0.1 },
    );

    const elements = container.querySelectorAll(
      '[data-anim], [data-anim-left], [data-anim-right], [data-anim-scale], [data-anim-fade], [data-anim-blur], [data-anim-pop], [data-anim-row], .anim-draw-line',
    );
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [containerRef]);

  return { activeIndex, scrollToIndex, getTotalStops };
}
