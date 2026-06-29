// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { Menu as DropdownMenuPrimitive } from '@base-ui/react/menu';

import { cn } from '@/lib/utils';

// AgDR-0047: migrated off @radix-ui/react-dropdown-menu to Base UI's Menu.
// Radix Content(sideOffset) -> Positioner(side/align/sideOffset) + Popup;
// `focus:` highlight -> `data-[highlighted]`; standalone Label -> styled div
// (Base UI's GroupLabel needs a Group). Trigger keeps `asChild` via render
// bridge. Animations -> Base UI data-starting/ending-style.
const DropdownMenu = DropdownMenuPrimitive.Root;

function DropdownMenuTrigger({
  asChild = false,
  children,
  ...props
}: { asChild?: boolean } & React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  if (asChild && React.isValidElement(children)) {
    return <DropdownMenuPrimitive.Trigger render={children} {...props} />;
  }
  return <DropdownMenuPrimitive.Trigger {...props}>{children}</DropdownMenuPrimitive.Trigger>;
}

function DropdownMenuContent({
  className,
  sideOffset = 4,
  side,
  align,
  ...props
}: Omit<React.ComponentProps<typeof DropdownMenuPrimitive.Popup>, 'className'> & {
  className?: string;
  sideOffset?: number;
  side?: React.ComponentProps<typeof DropdownMenuPrimitive.Positioner>['side'];
  align?: React.ComponentProps<typeof DropdownMenuPrimitive.Positioner>['align'];
}) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Positioner
        className="z-50"
        sideOffset={sideOffset}
        side={side}
        align={align}
      >
        <DropdownMenuPrimitive.Popup
          className={cn(
            // AgDR-0037 Tier 4 (popover/floating, no scrim) → glass-popover (near-opaque),
            // NOT glass-overlay (Tier 3, bg-card/0.8, designed for scrimmed modals): with no
            // scrim behind a dropdown the 20% translucency let the list bleed through.
            'z-50 min-w-[8rem] overflow-hidden rounded-xl border border-border/50 glass-popover p-1.5 text-popover-foreground shadow-2xl ring-1 ring-black/5 dark:ring-white/5',
            'origin-[var(--transform-origin)] transition-[transform,opacity] duration-150',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        />
      </DropdownMenuPrimitive.Positioner>
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuItem({
  className,
  inset,
  ...props
}: Omit<React.ComponentProps<typeof DropdownMenuPrimitive.Item>, 'className'> & {
  className?: string;
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        'relative flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors outline-none select-none',
        'data-[highlighted]:bg-muted/50 data-[highlighted]:text-foreground',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
        inset && 'pl-8',
        className,
      )}
      {...props}
    />
  );
}

// Standalone label (non-interactive). Base UI's Menu.GroupLabel requires a
// Menu.Group ancestor, so render a styled div for the shadcn standalone label.
function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { inset?: boolean }) {
  return (
    <div className={cn('px-2.5 py-2 text-sm font-medium', inset && 'pl-8', className)} {...props} />
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<typeof DropdownMenuPrimitive.Separator>, 'className'> & {
  className?: string;
}) {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn('-mx-1.5 my-1.5 h-px bg-border/50', className)}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
};
