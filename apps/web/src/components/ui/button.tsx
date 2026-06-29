// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  // `overflow-hidden` makes label overflow impossible at the primitive: content
  // is clipped to the button's rounded box, never spilling past the border. No
  // button relies on overflowing decorations (verified); the focus ring is a
  // box-shadow drawn outside the box, so it is unaffected. Long labels still
  // need a `truncate` span at the call site to ellipsize gracefully — this is
  // the hard floor that guarantees no escape anywhere.
  'inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:brightness-95 dark:hover:brightness-115 active:scale-[0.98]',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.98]',
        // OPAQUE subtle lift, NO backdrop-blur (AgDR-0037 Tier 1/2). `bg-muted`
        // is solid and a touch lighter than the surface — it reads as a raised
        // control without the dark slab of `bg-background`. Must stay opaque: a
        // translucent fill (`/30`) lets the lab-grid canvas show through, so the
        // button looks see-through. Hover brightens the fill (dark theme) +
        // lifts the border.
        outline:
          'border border-border bg-muted hover:brightness-95 dark:hover:brightness-110 hover:border-muted-foreground/20 active:scale-[0.98]',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 active:scale-[0.98]',
        ghost: 'hover:bg-muted/50 hover:text-foreground active:scale-[0.98]',
        link: 'text-primary underline-offset-4 hover:text-primary/80 hover:underline decoration-primary/50 transition-colors duration-200',
        // AgDR-0227: the module-themed primary action. Owns its appearance so
        // call sites use `variant="accent"` instead of pasting the --module-accent
        // fill/hover classes inline (was 45+ duplicated overrides across editors).
        // WCAG 1.4.3: the raw --module-accent (Hugin emerald hsl(160 65% 45%)) under
        // white text is only ~2.4:1. Darken the fill toward black via color-mix so
        // white text reaches ≥4.5:1 (60% accent + 40% black ≈ 5.3:1) while staying
        // visibly emerald; hover deepens further (keeps ≥4.5:1).
        accent:
          'bg-[color-mix(in_srgb,var(--module-accent)_60%,black)] text-white hover:bg-[color-mix(in_srgb,var(--module-accent)_50%,black)] active:scale-[0.98]',
        // AgDR-0227: positive/confirm action (accept call, save plate, confirm
        // reservation). Owns its appearance via the --color-success token so call
        // sites use `variant="success"` instead of pasting bg-emerald-600 / bg-green-600.
        success: 'bg-success text-success-foreground hover:bg-success/90 active:scale-[0.98]',
      },
      size: {
        default: 'h-10 px-5 py-2',
        xs: 'h-7 rounded-md px-2.5 text-xs',
        sm: 'h-9 rounded-md px-4 text-xs',
        lg: 'h-12 rounded-lg px-8 text-base',
        xl: 'h-14 rounded-xl px-10 text-lg',
        icon: 'h-10 w-10',
        'icon-sm': 'h-8 w-8',
        'icon-lg': 'h-12 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  readonly asChild?: boolean;
  readonly loading?: boolean;
  readonly ref?: React.Ref<HTMLButtonElement>;
}

// AgDR-0047: migrated off @radix-ui/react-slot to Base UI's `useRender`
// (the render-prop pattern is Base UI's asChild equivalent). The `asChild`
// prop surface is preserved and bridged to `render` so the ~11 call sites stay
// unchanged: when asChild + a single element child, that child is rendered with
// the button props merged in. Loading forces a real <button> (the spinner must
// wrap the child, which a single-element render can't express).
function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  children,
  disabled,
  ...props
}: Readonly<ButtonProps>) {
  // `ref` flows through `...props` into mergeProps (Base UI's useRender accepts
  // it) — not destructured, so we never touch the ref during render.
  const useSlot = asChild && !loading && React.isValidElement(children);
  const content = loading ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin" />
      {children}
    </>
  ) : (
    children
  );
  return useRender({
    defaultTagName: 'button',
    render: useSlot ? (children as React.ReactElement) : undefined,
    props: mergeProps<'button'>(
      {
        className: cn(buttonVariants({ variant, size, className })),
        disabled: Boolean(disabled) || loading,
      },
      props,
      useSlot ? {} : { children: content },
    ),
  });
}

export { Button, buttonVariants };
