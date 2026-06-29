// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// AgDR-0047: migrated off @radix-ui/react-label. Base UI has no standalone
// Label (only `Field.Label`, which requires a `Field.Root` context this
// generic htmlFor-based label doesn't have). Radix's Label only added
// double-click text-select prevention over a native `<label>` — not worth a
// dependency, so this renders a styled native label (same htmlFor/props
// surface, consumers unchanged).
const labelVariants = cva(
  'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
);

function Label({
  className,
  ...props
}: React.ComponentProps<'label'> & VariantProps<typeof labelVariants>) {
  // eslint-disable-next-line jsx-a11y/label-has-associated-control -- generic reusable label; association is the caller's responsibility via htmlFor
  return <label className={cn(labelVariants(), className)} {...props} />;
}

export { Label };
