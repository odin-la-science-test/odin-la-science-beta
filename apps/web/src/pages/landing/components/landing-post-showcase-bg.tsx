import { useLayoutEffect, useRef, useState } from 'react';

import postDark from '@/assets/landing/bg/landing-post-dark.webp';
import postLight from '@/assets/landing/bg/landing-post-light.webp';
import { useThemeStore } from '@/stores';

/**
 * Subtle grain-gradient texture covering all sections after the showcase.
 * Pre-baked from a static shader (speed=0) — replaces the runtime WebGL
 * canvas (8 Mpx) that was the main scroll-perf bottleneck.
 */
export function LandingPostShowcaseBg() {
  const { theme } = useThemeStore();
  const src = theme === 'light' ? postLight : postDark;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ top: number | string; height: number | string }>({
    top: '200dvh',
    height: '600dvh',
  });

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const container = wrapper?.parentElement;
    if (!container) return;

    const OVERLAP = 120;

    const measure = () => {
      const sections = container.querySelectorAll<HTMLElement>('[data-section]');
      const showcase = sections[1];
      const last = sections[sections.length - 1];
      if (!showcase || !last) return;
      const top = Math.max(0, showcase.offsetTop + showcase.offsetHeight - OVERLAP);
      const bottom = last.offsetTop + last.offsetHeight;
      setLayout({ top, height: Math.max(0, bottom - top) });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    container.querySelectorAll('[data-section]').forEach((s) => ro.observe(s));
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none absolute right-0 left-0 -z-10 overflow-hidden"
      style={{
        ...layout,
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0, black 180px, black calc(100% - 180px), transparent 100%)',
        maskImage:
          'linear-gradient(to bottom, transparent 0, black 180px, black calc(100% - 180px), transparent 100%)',
      }}
    >
      <img
        src={src}
        alt=""
        decoding="async"
        loading="lazy"
        className="h-full w-full object-cover opacity-50"
        draggable={false}
      />
    </div>
  );
}
