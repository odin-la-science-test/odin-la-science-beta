// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Toast as ToastPrimitives } from '@base-ui/react/toast';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// TOAST — Base UI Toast (AgDR-0047, migrated off @radix-ui/react-toast)
// ═══════════════════════════════════════════════════════════════════════════
// Base UI uses a toast MANAGER rather than Radix's declarative primitives. A
// module-level manager lets `toast()` (in @/hooks/use-toast) enqueue from
// anywhere; <Toaster/> mounts the Provider + Viewport that render the manager's
// toasts. The manager lives here (not in use-toast) to avoid a circular import.

export type ToastVariant = 'default' | 'destructive' | 'warning' | 'success';

export const toastManager = ToastPrimitives.createToastManager();

function ToastProvider({
  children,
  ...props
}: Readonly<Omit<React.ComponentProps<typeof ToastPrimitives.Provider>, 'toastManager'>>) {
  return (
    <ToastPrimitives.Provider toastManager={toastManager} {...props}>
      {children}
    </ToastPrimitives.Provider>
  );
}

function ToastViewport({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitives.Viewport>, 'className'> & {
  className?: string;
}) {
  return (
    <ToastPrimitives.Portal>
      <ToastPrimitives.Viewport
        className={cn(
          // pointer-events-none on the viewport so the (often empty) fixed
          // container never intercepts clicks — at the mobile breakpoint it spans
          // the full width at top-0 and would otherwise block the header (⋮/filter).
          // Individual toasts re-enable clicks via pointer-events-auto (toastVariants).
          'pointer-events-none fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse gap-3 p-4 sm:top-auto sm:right-0 sm:bottom-0 sm:flex-col md:max-w-[420px]',
          className,
        )}
        {...props}
      />
    </ToastPrimitives.Portal>
  );
}

const toastVariants = cva(
  // A toast is a no-scrim Tier-4 floating notification (AgDR-0037), so it uses the
  // dense glass tier (glass-popover-dense) — glass-overlay's translucency floor is
  // derived assuming a scrim behind it, which a toast does not have.
  'group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-lg border p-4 pr-8 shadow-2xl glass-popover-dense transition-[transform,opacity] duration-200 data-[starting-style]:translate-x-full data-[starting-style]:opacity-0 data-[ending-style]:translate-x-full data-[ending-style]:opacity-0',
  {
    variants: {
      variant: {
        default: 'border-border/50 text-foreground',
        destructive: 'border-destructive/50 text-destructive',
        warning: 'border-warning/50 text-warning',
        success: 'border-success/50 text-success',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Toast({
  className,
  variant,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitives.Root>, 'className'> &
  VariantProps<typeof toastVariants> & { className?: string }) {
  return <ToastPrimitives.Root className={cn(toastVariants({ variant }), className)} {...props} />;
}

function ToastAction({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitives.Action>, 'className'> & {
  className?: string;
}) {
  return (
    <ToastPrimitives.Action
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

function ToastClose({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitives.Close>, 'className'> & {
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <ToastPrimitives.Close
      // WCAG 2.2 SC 4.1.2 (Name, Role, Value): icon-only close button needs an
      // accessible name. Provide an i18n aria-label (can be overridden via props).
      aria-label={t('common.close')}
      className={cn(
        'absolute top-2 right-2 rounded-md p-1 text-foreground/50 opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:outline-none',
        className,
      )}
      {...props}
    >
      <X className="h-4 w-4" />
    </ToastPrimitives.Close>
  );
}

function ToastTitle({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitives.Title>, 'className'> & {
  className?: string;
}) {
  return <ToastPrimitives.Title className={cn('text-sm font-semibold', className)} {...props} />;
}

function ToastDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitives.Description>, 'className'> & {
  className?: string;
}) {
  return <ToastPrimitives.Description className={cn('text-sm opacity-90', className)} {...props} />;
}

type ToastProps = React.ComponentProps<typeof Toast>;
type ToastActionElement = React.ReactElement<typeof ToastAction>;

export {
  Toast,
  ToastAction,
  type ToastActionElement,
  ToastClose,
  ToastDescription,
  type ToastProps,
  ToastProvider,
  ToastTitle,
  ToastViewport,
};
