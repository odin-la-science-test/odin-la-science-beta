// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
import { type ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { Button } from './button';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

// ═══════════════════════════════════════════════════════════════════════════
// ICON BUTTON WITH TOOLTIP - Reusable button with consistent tooltip style
// ═══════════════════════════════════════════════════════════════════════════

interface IconButtonWithTooltipProps {
  icon: ReactNode;
  tooltip: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  /**
   * Accessible name override (WCAG 4.1.2). Defaults to `tooltip`: the visible
   * tooltip is only a description, so without a name a screen reader announces a
   * nameless icon button. Pass this only when the accessible name must differ
   * from the visible tooltip text.
   */
  ariaLabel?: string;
}

export function IconButtonWithTooltip({
  icon,
  tooltip,
  onClick,
  disabled = false,
  className,
  side = 'bottom',
  ariaLabel,
}: Readonly<IconButtonWithTooltipProps>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel ?? tooltip}
          className={cn('hover:bg-muted/50', className)}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={side}>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
