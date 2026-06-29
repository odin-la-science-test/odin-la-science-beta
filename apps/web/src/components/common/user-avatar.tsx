import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { getAvatarUrl } from '@/stores/auth-store';
import { useIsUserOnline } from '@/stores/online-users-store';

// ═══════════════════════════════════════════════════════════════════════════
// USER AVATAR - DRY composite component for displaying a user's avatar
//
// Encapsulates: Avatar + image/initials fallback + presence (isOnline)
// Use this component wherever another user's avatar is displayed.
// ═══════════════════════════════════════════════════════════════════════════

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-24 w-24 text-xl',
} as const;

type AvatarSize = keyof typeof SIZE_CLASSES;

interface UserAvatarProps {
  /** User ID — required for presence */
  readonly userId?: number;
  /** Avatar ID (e.g. "robot-1") — resolved via getAvatarUrl() */
  readonly avatarId?: string | null;
  /** Full name — used to generate the initials fallback */
  readonly name: string | undefined | null;
  /** Component size */
  readonly size?: AvatarSize;
  /** Show the green presence dot (default: true when userId is provided) */
  readonly showPresence?: boolean;
  readonly className?: string;
}

function getInitials(name: string | undefined | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const first = parts[0];
  if (parts.length === 0 || !first) return '?';
  if (parts.length === 1) return first.charAt(0).toUpperCase();
  const last = parts[parts.length - 1] ?? first;
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}

export function UserAvatar({
  userId,
  avatarId,
  name,
  size = 'md',
  showPresence,
  className,
}: UserAvatarProps) {
  const shouldShowPresence = showPresence ?? userId != null;
  const isOnline = useIsUserOnline(userId ?? 0);

  return (
    <Avatar className={cn(SIZE_CLASSES[size], className)} isOnline={shouldShowPresence && isOnline}>
      <AvatarImage src={getAvatarUrl(avatarId)} alt={name ?? ''} />
      <AvatarFallback className={SIZE_CLASSES[size]}>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
