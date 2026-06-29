// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import { type ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// AgDR-0227 — the primitive OWNS its appearance. Surface/border live here as variants;
// consumers pass `variant` + layout-only className (width, height, margin), never a
// fill/border override. Disabled styling is baked in so disabled fields are uniform.
const inputVariants = cva(
  cn(
    'flex h-10 w-full rounded-lg border px-4 py-2 text-sm transition-all duration-200',
    'placeholder:text-muted-foreground hover:border-muted-foreground/40',
    'focus:border-[var(--module-accent,var(--color-primary))] focus:ring-1 focus:ring-[var(--module-accent,var(--color-ring))] focus:outline-none',
    'disabled:cursor-not-allowed disabled:border-border/30 disabled:bg-muted/30 disabled:text-muted-foreground',
    'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
  ),
  {
    variants: {
      variant: {
        // Default — M3 outlined text field (transparent fill, subtle border).
        default: 'border-border/40 bg-field',
        // Subtle — compact / inline inputs (quick-create, inline reply): soft fill, no border.
        subtle: 'border-transparent bg-muted/30',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

type InputProps = ComponentProps<'input'> & VariantProps<typeof inputVariants>;

function Input({ className, type, variant, ref, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(inputVariants({ variant }), className)}
      spellCheck={true}
      ref={ref}
      {...props}
    />
  );
}

export { Input, inputVariants };
