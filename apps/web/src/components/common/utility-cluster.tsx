import { useTranslation } from 'react-i18next';
import { Bell } from 'lucide-react';

import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';

import { ManageMenu } from './manage-menu';
import { SystemFeedFlyout } from './system-feed-flyout';
import { UserMenu } from './user-menu';
import { UtilitiesMenu } from './utilities-menu';

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY CLUSTER — account · settings · notifications bell (interactive only)
//
// The always-available global INTERACTIVE utilities (NN/g utility navigation),
// top-right of the header in BOTH modes (AgDR-LOCAL-0024 / AgDR-0224 /
// AgDR-LOCAL-0030). Never primary nav, never tier-gated. Reaches the
// notification feed by ROLE accessor (registry.getNotificationProvider), never
// a hardcoded module id.
//
// NOT here (placed by source, AgDR-LOCAL-0031):
//   - online/offline-sync = PASSIVE status → the Status Bar (full in IDE,
//     minimal conditional ClassicStatusStrip in Classic), not an interactive
//     cluster icon.
//   - history = a command-log EDITING affordance (undo/redo universal + an
//     IDE-tier Timeline view), not a received feed → not a cluster member.
// ═══════════════════════════════════════════════════════════════════════════

export function UtilityCluster({ className }: Readonly<{ className?: string }>) {
  const { t } = useTranslation();
  const notifProvider = registry.getNotificationProvider();
  const { data: unreadData } = notifProvider?.useUnreadCount() ?? { data: undefined };
  const unreadCount = unreadData?.count ?? 0;
  // Resolved by ROLE — no hardcoded '/notifications' literal in the cluster
  // (AgDR-LOCAL-0031 §6); the bell only renders when the feed exposes a route.
  const notificationsPath = registry.getNotificationRoutePath();

  return (
    <div className={cn('flex shrink-0 items-center gap-0.5', className)}>
      {/* Notifications bell — SYSTEM feed flyout, reached by role accessor (AgDR-LOCAL-0031) */}
      {notifProvider && notificationsPath && (
        <SystemFeedFlyout
          icon={<Bell className="h-3.5 w-3.5" />}
          label={t('notifications.title')}
          badge={unreadCount}
          content={notifProvider.Flyout}
          seeAllRoute={notificationsPath}
          seeAllLabel={t('notifications.viewAll')}
        />
      )}

      {/* Utilities — cross-cutting / shared-service aggregate views (signets ·
          annotations · archive · files), a low-emphasis sub-menu, role-resolved
          (AgDR-LOCAL-0036). No-feed surfaces → progressive-disclosure menu, not a
          direct bell-style icon. */}
      <UtilitiesMenu />

      {/* Manage (gear) — app config: settings · theme · language · profiles (AgDR-LOCAL-0031) */}
      <ManageMenu />

      {/* Account (avatar) — identity only: account · logout (AgDR-LOCAL-0031) */}
      <UserMenu />
    </div>
  );
}
