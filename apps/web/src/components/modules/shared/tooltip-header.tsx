import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';

interface TooltipHeaderProps {
  shortLabel: string;
  fullLabel: string;
}

export function TooltipHeader({ shortLabel, fullLabel }: Readonly<TooltipHeaderProps>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="cursor-default border-b border-dotted border-muted-foreground/40 transition-colors hover:border-primary/60">
          {shortLabel}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top">{fullLabel}</TooltipContent>
    </Tooltip>
  );
}
