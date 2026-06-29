// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
import { type CSSProperties } from 'react';

import { cn } from '@/lib/utils';

import { DynamicIcon } from './dynamic-icon';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE ICON — Renders svgIcon when available, falls back to Lucide
// Single source of truth for module icon rendering across the app.
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleIconProps {
  readonly icon: string;
  readonly svgIcon?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly strokeWidth?: number;
  /** Disable the default scale-[1.2] applied to SVG icons to compensate viewBox whitespace */
  readonly noScale?: boolean;
}

export function ModuleIcon({
  icon,
  svgIcon,
  className,
  style,
  strokeWidth,
  noScale,
}: ModuleIconProps) {
  if (svgIcon) {
    return (
      <img
        src={`/module-icons/${svgIcon}.svg`}
        alt=""
        aria-hidden
        className={cn(!noScale && 'scale-[1.2]', className)}
        style={style}
      />
    );
  }
  return <DynamicIcon name={icon} className={className} style={style} strokeWidth={strokeWidth} />;
}
