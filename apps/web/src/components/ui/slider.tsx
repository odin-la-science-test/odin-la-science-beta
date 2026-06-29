// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { Slider as SliderPrimitive } from '@base-ui/react/slider';

import { cn } from '@/lib/utils';

// AgDR-0047: migrated off @radix-ui/react-slider to Base UI. Base UI wraps the
// track in a `Control`, renames Radix `Range` -> `Indicator`, and nests `Thumb`
// inside `Track`. `className` narrowed to string for the cn() pattern.
function Slider({
  className,
  ...props
}: Omit<React.ComponentProps<typeof SliderPrimitive.Root>, 'className'> & {
  className?: string;
}) {
  return (
    <SliderPrimitive.Root className={cn('relative w-full', className)} {...props}>
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center select-none">
        <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
          <SliderPrimitive.Indicator className="absolute h-full bg-[var(--module-accent,var(--color-primary))]" />
          <SliderPrimitive.Thumb
            className={cn(
              'block h-4 w-4 rounded-full border border-border/50 bg-card shadow-sm transition-colors',
              'hover:border-[var(--module-accent,var(--color-primary))]',
              'focus-visible:ring-1 focus-visible:ring-[var(--module-accent,var(--color-ring))] focus-visible:outline-none',
              'disabled:pointer-events-none disabled:opacity-50',
            )}
          />
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };
