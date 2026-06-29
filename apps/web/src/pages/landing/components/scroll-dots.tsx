import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';

interface ScrollDotsProps {
  activeIndex: number;
  totalSections: number;
  footerIndex: number;
  onDotClick?: (index: number) => void;
}

/**
 * Scroll progress — clickable filled line.
 */
export function ScrollDots({ activeIndex, totalSections, onDotClick }: Readonly<ScrollDotsProps>) {
  const { t } = useTranslation();
  const trackRef = useRef<HTMLButtonElement>(null);
  const progress = totalSections <= 1 ? 0 : (activeIndex / (totalSections - 1)) * 100;

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!onDotClick || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const ratio = Math.max(0, Math.min(1, y / rect.height));
      const index = Math.round(ratio * (totalSections - 1));
      onDotClick(index);
    },
    [onDotClick, totalSections],
  );

  return (
    <div className="fixed top-1/2 right-6 z-40 hidden -translate-y-1/2 md:flex">
      {/* Wide invisible hit area around the thin bar */}
      <button
        type="button"
        ref={trackRef}
        aria-label={t('landing.scrollProgress')}
        className="group relative flex h-28 w-8 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={handleClick}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && onDotClick) onDotClick(activeIndex);
        }}
      >
        {/* Visual track */}
        <div className="relative h-full w-[3px] overflow-hidden rounded-full bg-foreground/15 transition-colors group-hover:bg-foreground/20">
          <div
            className="absolute top-0 right-0 left-0 rounded-full bg-primary/50 transition-all duration-700 ease-out group-hover:bg-primary/60"
            style={{ height: `${progress}%` }}
          />
        </div>
      </button>
    </div>
  );
}
