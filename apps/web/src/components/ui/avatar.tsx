// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar as AvatarPrimitive } from '@base-ui/react/avatar';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// AgDR-0227: AvatarFallback owns its appearance via a cva variant. The
// brand-gradient fallback (user/account avatars) is `variant="gradient"`, so
// call sites stop pasting the `bg-gradient-to-br from-primary to-accent` fill.
const avatarFallbackVariants = cva('flex h-full w-full items-center justify-center rounded-full', {
  variants: {
    variant: {
      default: 'bg-muted',
      gradient: 'bg-gradient-to-br from-primary to-accent text-primary-foreground',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

// AgDR-0047: migrated off @radix-ui/react-avatar to Base UI. Same
// Root/Image/Fallback anatomy; `className` narrowed to string for the shadcn
// cn() pattern (Base UI types it `string | (state) => string`).
interface AvatarProps extends Omit<React.ComponentProps<typeof AvatarPrimitive.Root>, 'className'> {
  className?: string;
  /** Shows a green presence dot at the bottom right */
  isOnline?: boolean;
}

function Avatar({ className, isOnline, children, ...props }: Readonly<AvatarProps>) {
  const { t } = useTranslation();
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative flex h-10 w-10 shrink-0 overflow-visible rounded-full transition-all duration-200',
        className,
      )}
      {...props}
    >
      {children}
      {isOnline && (
        <span
          role="img"
          aria-label={t('common.online')}
          className="absolute right-0 bottom-0 z-10 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background"
        />
      )}
    </AvatarPrimitive.Root>
  );
}

function AvatarImage({
  className,
  ...props
}: Omit<React.ComponentProps<typeof AvatarPrimitive.Image>, 'className'> & {
  className?: string;
}) {
  return (
    <AvatarPrimitive.Image
      className={cn('aspect-square h-full w-full rounded-full', className)}
      {...props}
    />
  );
}

function AvatarFallback({
  className,
  variant,
  ...props
}: Omit<React.ComponentProps<typeof AvatarPrimitive.Fallback>, 'className'> & {
  className?: string;
} & VariantProps<typeof avatarFallbackVariants>) {
  return (
    <AvatarPrimitive.Fallback
      className={cn(avatarFallbackVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarImage };
