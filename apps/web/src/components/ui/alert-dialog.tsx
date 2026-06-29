// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';
import { type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

import { buttonVariants } from './button';

// AgDR-0047: migrated off @radix-ui/react-alert-dialog to Base UI. Radix
// `Overlay` -> `Backdrop`, `Content` -> `Popup`. Base UI's AlertDialog has no
// separate `Action`/`Cancel` — both are a styled `Close` (the consumer's
// onClick performs the action; closing is automatic). Trigger keeps `asChild`
// via a render bridge. Animations -> Base UI data-starting/ending-style.
const AlertDialog = AlertDialogPrimitive.Root;
const AlertDialogPortal = AlertDialogPrimitive.Portal;

function AlertDialogTrigger({
  asChild = false,
  children,
  ...props
}: { asChild?: boolean } & React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  if (asChild && React.isValidElement(children)) {
    return <AlertDialogPrimitive.Trigger render={children} {...props} />;
  }
  return <AlertDialogPrimitive.Trigger {...props}>{children}</AlertDialogPrimitive.Trigger>;
}

function AlertDialogOverlay({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Backdrop>, 'className'> & {
  className?: string;
}) {
  return (
    <AlertDialogPrimitive.Backdrop
      className={cn(
        'fixed inset-0 z-50 scrim transition-opacity duration-200',
        'data-[ending-style]:opacity-0 data-[starting-style]:opacity-0',
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogContent({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Popup>, 'className'> & {
  className?: string;
}) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Popup
        className={cn(
          // AgDR-0037 Tier-3: a modal/dialog is an OVERLAY → glass-overlay (matches
          // the command palette + the scrim backdrop below), not glass-card.
          'fixed top-1/2 left-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border border-border/30 glass-overlay p-6 shadow-lg',
          'origin-center transition-[transform,opacity] duration-200',
          'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
          'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
          className,
        )}
        {...props}
      />
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({
  className,
  ...props
}: Readonly<React.HTMLAttributes<HTMLDivElement>>) {
  return (
    <div className={cn('flex flex-col space-y-2 text-center sm:text-left', className)} {...props} />
  );
}

function AlertDialogFooter({
  className,
  ...props
}: Readonly<React.HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Title>, 'className'> & {
  className?: string;
}) {
  return (
    <AlertDialogPrimitive.Title className={cn('text-lg font-semibold', className)} {...props} />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Description>, 'className'> & {
  className?: string;
}) {
  return (
    <AlertDialogPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

// Radix Action/Cancel -> Base UI Close (closing is automatic; the consumer's
// onClick still runs for the confirm action). AgDR-0227: `variant` forwards to
// buttonVariants so a destructive confirm is `variant="destructive"` instead of
// pasting the bg-destructive fill at the call site.
function AlertDialogAction({
  className,
  variant,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Close>, 'className'> & {
  className?: string;
} & Pick<VariantProps<typeof buttonVariants>, 'variant'>) {
  return (
    <AlertDialogPrimitive.Close className={cn(buttonVariants({ variant }), className)} {...props} />
  );
}

function AlertDialogCancel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AlertDialogPrimitive.Close>, 'className'> & {
  className?: string;
}) {
  return (
    <AlertDialogPrimitive.Close
      className={cn(buttonVariants({ variant: 'outline' }), 'mt-2 sm:mt-0', className)}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
};
