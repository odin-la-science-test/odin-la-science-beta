// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { Select as SelectPrimitive } from '@base-ui/react/select';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

import { cn } from '@/lib/utils';

// AgDR-0047: migrated off @radix-ui/react-select to Base UI. Radix Content ->
// Positioner + Popup + List (Viewport -> List); ScrollUpButton/DownButton ->
// ScrollUpArrow/DownArrow; Icon `asChild` -> Icon wrapping the chevron; Label ->
// GroupLabel; `position="popper"` -> Positioner `alignItemWithTrigger`.
// Animations -> Base UI data-starting/ending-style.
const Select = SelectPrimitive.Root;

const SelectGroup = SelectPrimitive.Group;

const SelectValue = SelectPrimitive.Value;

// AgDR-0227 — appearance owned by the primitive (variants/tokens), not consumer className.
const selectTriggerVariants = cva(
  cn(
    'flex w-full items-center justify-between rounded-md text-sm ring-offset-background',
    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-muted-foreground [&>span]:line-clamp-1',
  ),
  {
    variants: {
      variant: {
        default: 'h-10 border border-border bg-field px-3 py-2',
        // Ghost — borderless inline trigger (e.g. a role picker inside a table row).
        ghost: 'border-0 bg-transparent',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

function SelectTrigger({
  className,
  children,
  variant,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Trigger>, 'className'> & {
  className?: string;
} & VariantProps<typeof selectTriggerVariants>) {
  return (
    <SelectPrimitive.Trigger
      className={cn(selectTriggerVariants({ variant }), className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon>
        <ChevronDown className="h-4 w-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>, 'className'> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.ScrollUpArrow
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <ChevronUp className="h-4 w-4" />
    </SelectPrimitive.ScrollUpArrow>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>, 'className'> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.ScrollDownArrow
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <ChevronDown className="h-4 w-4" />
    </SelectPrimitive.ScrollDownArrow>
  );
}

function SelectContent({
  className,
  children,
  position = 'popper',
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Popup>, 'className'> & {
  className?: string;
  position?: 'popper' | 'item-aligned';
}) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        className="z-50"
        sideOffset={4}
        alignItemWithTrigger={position === 'item-aligned'}
      >
        <SelectPrimitive.Popup
          className={cn(
            // AgDR-0037 Tier-4 (no-scrim floating menu) → glass-popover, matching
            // dropdown-menu.tsx — not solid bg-popover (two treatments for the same tier).
            'relative z-50 max-h-[var(--available-height)] min-w-[8rem] origin-[var(--transform-origin)] overflow-x-hidden overflow-y-auto rounded-md border glass-popover text-popover-foreground shadow-md',
            'transition-[transform,opacity] duration-150',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            className,
          )}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List className="p-1">{children}</SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.GroupLabel>, 'className'> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.GroupLabel
      className={cn('py-1.5 pr-2 pl-8 text-sm font-semibold', className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Item>, 'className'> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.Item
      className={cn(
        'relative flex w-full cursor-default items-center rounded-sm py-1.5 pr-2 pl-8 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground',
        className,
      )}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-4 w-4" />
        </SelectPrimitive.ItemIndicator>
      </span>

      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Separator>, 'className'> & {
  className?: string;
}) {
  return (
    <SelectPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-muted', className)} {...props} />
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
