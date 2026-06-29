// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { Separator as SeparatorPrimitive } from '@base-ui/react/separator';

import { cn } from '@/lib/utils';

// AgDR-0047: migrated off @radix-ui/react-separator to Base UI. Base UI's
// Separator is exported directly (no `.Root`), is always accessible (no Radix
// `decorative` prop), and types `className` as `string | (state) => string`
// — narrowed to `string` here so the shadcn `cn()` pattern type-checks.
function Separator({
  className,
  orientation = 'horizontal',
  ...props
}: Omit<React.ComponentProps<typeof SeparatorPrimitive>, 'className'> & {
  className?: string;
}) {
  return (
    <SeparatorPrimitive
      orientation={orientation}
      className={cn(
        'shrink-0 bg-border/50',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
      {...props}
    />
  );
}

export { Separator };
