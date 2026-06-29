import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { LogOut, UserPlus } from 'lucide-react';

import { Button } from '@/components/ui';
import { useGuestGuard, useLogout } from '@/hooks';

export function GuestBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isGuest } = useGuestGuard();
  const { logout } = useLogout();

  if (!isGuest) return null;

  return (
    <div className="flex shrink-0 items-center justify-center gap-3 border-b border-primary/20 bg-primary/10 px-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{t('guest.banner.message')}</span>
      <Button size="xs" onClick={() => void navigate('/register')} className="gap-1.5">
        <UserPlus className="h-3 w-3" />
        {t('guest.banner.cta')}
      </Button>
      <Button
        variant="ghost"
        size="xs"
        onClick={() => void logout()}
        className="gap-1.5 text-muted-foreground"
      >
        <LogOut className="h-3 w-3" />
        {t('guest.banner.exit')}
      </Button>
    </div>
  );
}
