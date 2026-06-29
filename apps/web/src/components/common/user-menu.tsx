import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { LogOut, User } from 'lucide-react';
import { motion } from 'motion/react';

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui';
import { useGuestGuard, useLogout } from '@/hooks';
import { useAuthStore, type User as UserType } from '@/stores';
import { getAvatarUrl } from '@/stores/auth-store';

function MenuContent({
  user,
  logout,
  getInitials,
  getRoleLabel,
  navigate,
  t,
  variant = 'default',
  canWrite,
}: Readonly<{
  user: UserType | null;
  logout: () => void;
  getInitials: () => string;
  getRoleLabel: () => string;
  navigate: (path: string) => void;
  t: (key: string, opts?: Record<string, string>) => string;
  variant?: 'default' | 'bottomBar';
  canWrite: boolean;
}>) {
  // Accessible name for the icon-only avatar trigger. Without it the trigger's
  // only accessible name is the avatar initials, which is poor for screen
  // readers and not a stable locator.
  const accountLabel = user?.firstName
    ? `${user.firstName} ${user.lastName}`
    : getRoleLabel() || t('settings.profile');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === 'bottomBar' ? (
          <button
            aria-label={accountLabel}
            className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-muted-foreground transition-colors"
          >
            <Avatar className="h-6 w-6 transition-all hover:brightness-125">
              <AvatarImage src={getAvatarUrl(user?.avatarId)} />
              <AvatarFallback variant="gradient" className="text-[10px] font-medium">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <span className="text-[10px] leading-tight font-medium">
              {(user?.firstName ?? getRoleLabel()) || t('common.more')}
            </span>
          </button>
        ) : (
          <Button
            aria-label={accountLabel}
            variant="ghost"
            className="h-6 w-6 rounded-full p-0 transition-all hover:bg-transparent active:scale-95"
          >
            <Avatar className="h-6 w-6 transition-all hover:brightness-125">
              <AvatarImage src={getAvatarUrl(user?.avatarId)} />
              <AvatarFallback variant="gradient" className="text-[10px] font-medium">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {/* User Info */}
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm leading-none font-medium">
              {user?.firstName ? `${user.firstName} ${user.lastName}` : getRoleLabel()}
            </p>
            {user?.email && <p className="text-xs text-muted-foreground">{user.email}</p>}
            {user?.firstName && (
              <p className="text-xs font-medium text-primary">{getRoleLabel()}</p>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Profile (hidden for guests) */}
        {canWrite && (
          <DropdownMenuItem onClick={() => void navigate('/profile')} className="cursor-pointer">
            <User className="mr-2 h-4 w-4 text-muted-foreground" />
            {t('settings.profile')}
          </DropdownMenuItem>
        )}
        {/* Account menu = identity only (AgDR-LOCAL-0031). Settings / theme /
            language / profiles live in the Manage gear menu, not here. */}

        {/* Logout */}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={logout}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          {t('common.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserMenu({ variant }: { variant?: 'default' | 'bottomBar' } = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { logout } = useLogout();
  const { canWrite } = useGuestGuard();

  const getInitials = () => {
    if (!user) return 'U';
    return `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U';
  };

  const getRoleLabel = () => {
    if (!user) return '';
    const roleLabelMap: Record<string, string> = {
      GUEST: t('settings.roles.guest'),
      USER: t('settings.roles.user'),
      SITE_ADMIN: t('settings.roles.admin'),
    };
    return roleLabelMap[user.role] ?? t('settings.guest');
  };

  return (
    <MenuContent
      user={user}
      logout={() => void logout()}
      getInitials={getInitials}
      getRoleLabel={getRoleLabel}
      navigate={(path) => void navigate(path)}
      t={t}
      variant={variant}
      canWrite={canWrite}
    />
  );
}

/**
 * UserMenu with absolute positioning (for pages without header)
 */
export function UserMenuAbsolute() {
  return (
    <motion.div
      className="absolute top-4 right-4 z-50"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.3 }}
    >
      <UserMenu />
    </motion.div>
  );
}
