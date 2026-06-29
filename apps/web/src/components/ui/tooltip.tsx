// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';

import { cn } from '@/lib/utils';

// AgDR-0047: migrated off @radix-ui/react-tooltip to Base UI. Structural
// changes: Radix `Content` (with sideOffset) becomes `Positioner` (sideOffset)
// wrapping `Popup` (the styled surface); open/close animation switches from
// Radix `data-[state=closed]` to Base UI `data-starting-style`/`-ending-style`.
// Base UI renamed Radix's `delayDuration` -> `delay`; bridge it so existing
// `<TooltipProvider delayDuration={...}>` call sites stay unchanged.
function TooltipProvider({
  delayDuration,
  delay,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider> & {
  delayDuration?: number;
}) {
  return <TooltipPrimitive.Provider delay={delay ?? delayDuration} {...props} />;
}

const Tooltip = TooltipPrimitive.Root;

// asChild -> Base UI `render` bridge so the existing `<TooltipTrigger asChild>`
// call sites stay unchanged.
function TooltipTrigger({
  asChild = false,
  children,
  ...props
}: { asChild?: boolean } & React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  if (asChild && React.isValidElement(children)) {
    return <TooltipPrimitive.Trigger render={children} {...props} />;
  }
  return <TooltipPrimitive.Trigger {...props}>{children}</TooltipPrimitive.Trigger>;
}

// In Radix, `side`/`align`/`sideOffset` positioned the Content; in Base UI they
// live on the Positioner. Route them there so the existing `<TooltipContent
// side=... />` call sites stay unchanged.
function TooltipContent({
  className,
  side,
  align,
  sideOffset = 6,
  ...props
}: Omit<React.ComponentProps<typeof TooltipPrimitive.Popup>, 'className'> & {
  className?: string;
  side?: React.ComponentProps<typeof TooltipPrimitive.Positioner>['side'];
  align?: React.ComponentProps<typeof TooltipPrimitive.Positioner>['align'];
  sideOffset?: number;
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        className="z-50"
        side={side}
        align={align}
        sideOffset={sideOffset}
      >
        <TooltipPrimitive.Popup
          className={cn(
            'z-50 overflow-hidden rounded-md px-3 py-1.5 text-xs font-medium',
            // AgDR-0037 Tier-4 floating surface — the closed glass catalogue maps
            // tooltips to glass-popover-dense (AgDR-LOCAL-0017), not a solid bg-card.
            'border border-border/50 glass-popover-dense text-popover-foreground shadow-lg',
            // Base UI transition idiom: animate in/out via starting/ending style
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-150',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
