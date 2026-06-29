import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { BookOpen, GraduationCap, Info, Keyboard, LifeBuoy } from 'lucide-react';

import { APP_VERSION } from '@/lib/app-version';
import { registry } from '@/lib/module-registry';
import { useTourStore } from '@/stores/tour-store';

import { MenuItem, MenuSeparator } from './menu-primitives';
import type { OnCloseProps } from './types';

export function HelpMenuContent({ onClose }: Readonly<OnCloseProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setActiveTour = useTourStore((s) => s.setActiveTour);

  return (
    <>
      <MenuItem
        onClick={() => {
          setActiveTour('global-shell');
          onClose();
        }}
      >
        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span>{t('tour.replay')}</span>
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        onClick={() => {
          void navigate('/docs');
          onClose();
        }}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span>{t('menuBar.documentation')}</span>
      </MenuItem>
      <MenuItem
        onClick={() => {
          // eslint-disable-next-line no-restricted-syntax -- deliberate product cross-link (help → support module); not a system-capability coupling (AgDR-LOCAL-0030 "core never names a module" targets system surfaces reached by role accessor).
          void navigate(registry.getRoutePath('support') ?? '/lab/support');
          onClose();
        }}
      >
        <LifeBuoy className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span>{t('menuBar.support')}</span>
      </MenuItem>
      <MenuItem
        onClick={() => {
          void navigate('/settings');
          onClose();
        }}
      >
        <Keyboard className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span>{t('menuBar.keyboardShortcuts')}</span>
      </MenuItem>
      <MenuSeparator />
      <MenuItem onClick={onClose} disabled>
        <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span>{t('menuBar.about')}</span>
        <span className="ml-auto text-[10px] text-muted-foreground/50">
          {'v'}
          {APP_VERSION}
        </span>
      </MenuItem>
    </>
  );
}
