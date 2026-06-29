import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Mail, MessageSquare, Shield, Ticket, Users } from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Label, Switch } from '@/components/ui';

// ─── Notification Category Row ───

interface NotifCategoryProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  inApp: boolean;
  email: boolean;
  onToggleInApp: () => void;
  onToggleEmail: () => void;
}

function NotifCategory({
  icon,
  label,
  description,
  inApp,
  email,
  onToggleInApp,
  onToggleEmail,
}: Readonly<NotifCategoryProps>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-muted/20">
      <div className="mt-0.5 shrink-0 text-muted-foreground">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Bell className="h-3 w-3 text-muted-foreground" />
          <Switch
            checked={inApp}
            onChange={onToggleInApp}
            label={`${label} — ${t('settingsPage.notifInApp')}`}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Mail className="h-3 w-3 text-muted-foreground" />
          <Switch
            checked={email}
            onChange={onToggleEmail}
            label={`${label} — ${t('settingsPage.notifEmail')}`}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Notifications Section ───

export function NotificationsSection() {
  const { t } = useTranslation();

  const [prefs, setPrefs] = useState({
    supportInApp: true,
    supportEmail: true,
    orgInApp: true,
    orgEmail: true,
    loginInApp: true,
    loginEmail: false,
    shareInApp: true,
    shareEmail: false,
    moduleInApp: true,
    moduleEmail: false,
  });

  const toggle = (key: keyof typeof prefs) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  return (
    <FormSection
      id="notifications"
      title={t('settingsPage.notifications')}
      description={t('settingsPage.notificationsDesc')}
      icon={Bell}
      delay={3}
    >
      {/* Column headers */}
      <div className="flex items-center justify-end gap-3 px-3 pb-1">
        <div className="flex items-center gap-1.5">
          <Bell className="h-3 w-3 text-muted-foreground" />
          <Label className="text-[10px] tracking-wider text-muted-foreground uppercase">
            {t('settingsPage.notifInApp')}
          </Label>
        </div>
        <div className="flex items-center gap-1.5">
          <Mail className="h-3 w-3 text-muted-foreground" />
          <Label className="text-[10px] tracking-wider text-muted-foreground uppercase">
            {t('settingsPage.notifEmail')}
          </Label>
        </div>
      </div>

      <div className="space-y-0.5">
        <NotifCategory
          icon={<Ticket className="h-4 w-4" />}
          label={t('settingsPage.notifSupport')}
          description={t('settingsPage.notifSupportDesc')}
          inApp={prefs.supportInApp}
          email={prefs.supportEmail}
          onToggleInApp={() => toggle('supportInApp')}
          onToggleEmail={() => toggle('supportEmail')}
        />
        <NotifCategory
          icon={<Users className="h-4 w-4" />}
          label={t('settingsPage.notifOrganization')}
          description={t('settingsPage.notifOrganizationDesc')}
          inApp={prefs.orgInApp}
          email={prefs.orgEmail}
          onToggleInApp={() => toggle('orgInApp')}
          onToggleEmail={() => toggle('orgEmail')}
        />
        <NotifCategory
          icon={<Shield className="h-4 w-4" />}
          label={t('settingsPage.notifLogin')}
          description={t('settingsPage.notifLoginDesc')}
          inApp={prefs.loginInApp}
          email={prefs.loginEmail}
          onToggleInApp={() => toggle('loginInApp')}
          onToggleEmail={() => toggle('loginEmail')}
        />
        <NotifCategory
          icon={<MessageSquare className="h-4 w-4" />}
          label={t('settingsPage.notifShare')}
          description={t('settingsPage.notifShareDesc')}
          inApp={prefs.shareInApp}
          email={prefs.shareEmail}
          onToggleInApp={() => toggle('shareInApp')}
          onToggleEmail={() => toggle('shareEmail')}
        />
      </div>

      <p className="px-3 pt-2 text-[10px] text-muted-foreground/60">
        {t('settingsPage.notifSecurityNote')}
      </p>
    </FormSection>
  );
}
