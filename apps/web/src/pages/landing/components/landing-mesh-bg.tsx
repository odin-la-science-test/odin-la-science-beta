import { useLayoutEffect, useRef, useState } from 'react';

import meshDark from '@/assets/landing/bg/landing-mesh-dark.webp';
import meshLight from '@/assets/landing/bg/landing-mesh-light.webp';
import { useThemeStore } from '@/stores';

/**
 * Mesh gradient background spanning hero + showcase. Pre-baked from a static
 * shader (speed=0) — replaces the runtime WebGL canvas to remove the per-frame
 * compositing cost that dominated scroll performance.
 */
export function LandingMeshBg() {
  const { theme } = useThemeStore();
  const src = theme === 'light' ? meshLight : meshDark;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | string>('200dvh');

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const container = wrapper?.parentElement;
    if (!container) return;

    const measure = () => {
      const sections = container.querySelectorAll<HTMLElement>('[data-section]');
      const hero = sections[0];
      const showcase = sections[1];
      if (!hero || !showcase) return;
      setHeight(showcase.offsetTop + showcase.offsetHeight);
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
      className="pointer-events-none absolute top-0 right-0 left-0 -z-10 overflow-hidden"
      style={{
        height,
        WebkitMaskImage:
          'linear-gradient(to bottom, black 0, black calc(100% - 220px), transparent 100%)',
        maskImage:
          'linear-gradient(to bottom, black 0, black calc(100% - 220px), transparent 100%)',
      }}
    >
      <img
        src={src}
        alt=""
        decoding="async"
        fetchPriority="high"
        className="h-full w-full object-cover"
        draggable={false}
      />
    </div>
  );
}
