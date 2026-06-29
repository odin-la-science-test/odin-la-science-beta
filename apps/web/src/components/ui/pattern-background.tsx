// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
'use client';

import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

interface PatternBackgroundProps {
  readonly children?: ReactNode;
  readonly className?: string;
  /** Pattern variant: 'grid' for lines, 'grid-small' for smaller lines, 'dots' for dot pattern */
  readonly variant?: 'grid' | 'grid-small' | 'dots';
}

/**
 * Pattern Background Effect - Aceternity UI
 * Clean, minimal background for professional pages
 *
 * @example
 * <PatternBackground variant="dots">
 *   <div>Your content here</div>
 * </PatternBackground>
 */
export function PatternBackground({
  children,
  className,
  variant = 'dots',
}: PatternBackgroundProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const checkTheme = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Subtle colours based on theme
  const dotColor = isDark ? 'rgba(255,255,255,0.04)' : '#DDD6FE';
  const gridColor = isDark ? 'rgba(255,255,255,0.03)' : '#EEEBFF';

  // Per-variant styles using inline styles to avoid overrides
  const gridSmallOrDots: CSSProperties =
    variant === 'grid-small'
      ? {
          backgroundSize: '20px 20px',
          backgroundImage:
            `linear-gradient(to right, ${gridColor} 1px, transparent 1px),` +
            `linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
        }
      : {
          backgroundSize: '20px 20px',
          backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
        };
  const patternStyle: CSSProperties =
    variant === 'grid'
      ? {
          backgroundSize: '40px 40px',
          backgroundImage:
            `linear-gradient(to right, ${gridColor} 1px, transparent 1px),` +
            `linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
        }
      : gridSmallOrDots;

  return (
    <div
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ zIndex: 0 }}
    >
      {/* Pattern with inline styles */}
      <div className="absolute inset-0" style={patternStyle} />

      {/* Radial gradient for faded look on edges */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]" />

      {children && <div className="pointer-events-auto relative z-10">{children}</div>}
    </div>
  );
}

/**
 * Simple Dot Background - Aceternity UI style
 * For dashboard/main app pages
 */
export function DotBackground({ className }: Readonly<{ className?: string }>) {
  return <PatternBackground variant="dots" className={className} />;
}

/**
 * Grid Background - Aceternity UI style
 * For dashboard/main app pages
 */
export function GridBackground({ className }: Readonly<{ className?: string }>) {
  return <PatternBackground variant="grid-small" className={className} />;
}
