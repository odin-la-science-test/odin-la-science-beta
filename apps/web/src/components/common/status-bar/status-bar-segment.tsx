import type { CSSProperties, ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { cn } from '@/lib/utils';

// ─── Single status bar segment ───

interface StatusBarSegmentProps {
  text: string;
  icon?: string;
  tooltip?: string;
  onClick?: () => void;
  className?: string;
  style?: CSSProperties;
  customIcon?: ReactNode;
}

export function StatusBarSegment({
  text,
  icon,
  tooltip,
  onClick,
  className,
  style,
  customIcon,
}: Readonly<StatusBarSegmentProps>) {
  const isClickable = !!onClick;

  const btn = (
    <button
      type="button"
      onClick={onClick}
      disabled={!isClickable}
      style={style}
      className={cn(
        'flex items-center gap-1 rounded-sm px-1.5 py-0.5 transition-colors duration-100',
        'text-muted-foreground/60',
        isClickable
          ? 'cursor-pointer hover:bg-muted/40 hover:text-muted-foreground'
          : 'cursor-default',
        className,
      )}
    >
      {customIcon ?? (icon && <DynamicIcon name={icon} className="h-2.5 w-2.5" />)}
      <span className="max-w-[200px] truncate">{text}</span>
    </button>
  );

  if (!tooltip) return btn;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}
