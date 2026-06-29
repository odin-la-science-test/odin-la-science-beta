import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Check, Shield, User } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { registry } from '@/lib/module-registry';
import type { ModuleAction } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';
import { useAuthStore, useWorkspaceStore } from '@/stores';
import { useAdminViewStore } from '@/stores/admin-view-store';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';

import { MenuItem, MenuSeparator } from './menu-primitives';
import type { OnCloseProps } from './types';

// AgDR-LOCAL-0025: the overflow body. `actions` is the pre-derived overflow
// bucket (secondary/rare, context:always) passed by ModuleToolbar — no longer
// filtered by the legacy `placement` flag here.
export function ModuleMenuContent({
  actions = [],
  onClose,
}: Readonly<OnCloseProps & { actions?: ModuleAction[] }>) {
  const { t } = useTranslation();
  const location = useLocation();
  const isAdmin = useAuthStore((s) => s.user?.role === 'SITE_ADMIN');

  // Resolve current module for admin view toggle
  const currentMod = registry.getByRoute(location.pathname);
  const hasAdminView = isAdmin && currentMod?.adminView;
  const isUserViewForced = useAdminViewStore((s) =>
    currentMod ? s.isUserViewForced(currentMod.id) : false,
  );
  const toggleView = useAdminViewStore((s) => s.toggleView);

  const isClassic = useWorkspaceStore((s) => s.layoutMode === 'classic');
  const dynamicTabs = useBottomPanelStore((s) => s.dynamicTabs);
  const setBottomVisible = useBottomPanelStore((s) => s.setVisible);
  const setBottomActiveTab = useBottomPanelStore((s) => s.setActiveTab);

  const menuActions = actions;

  // In classic mode, bottom panel tabs are surfaced as menu items — but only the
  // openable ones (AgDR-LOCAL-0026): contextual/selection-driven tabs (comparison)
  // are opened by their selection action, never listed here (else they open empty).
  const bottomTabItems = isClassic ? dynamicTabs.filter((t) => t.context !== 'selection') : [];

  // Nothing to show if no actions, no admin toggle, and no bottom tabs
  if (menuActions.length === 0 && !hasAdminView && bottomTabItems.length === 0) return null;

  return (
    <>
      {menuActions.map((action, index) => {
        const isActive = action.isActive?.() ?? false;
        const isDisabled = action.isDisabled?.() ?? false;

        return (
          <span key={action.id}>
            {action.separator && index > 0 && <MenuSeparator />}
            <MenuItem
              onClick={() => {
                action.action();
                onClose();
              }}
              disabled={isDisabled}
            >
              <DynamicIcon
                name={action.icon}
                className={cn(
                  'h-3.5 w-3.5 shrink-0',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )}
              />
              <span className="flex-1">{t(action.labelKey)}</span>
              {isActive && <Check aria-hidden="true" className="h-3 w-3 shrink-0 text-primary" />}
            </MenuItem>
          </span>
        );
      })}

      {/* Admin view toggle */}
      {hasAdminView && currentMod && (
        <>
          {menuActions.length > 0 && <MenuSeparator />}
          <MenuItem
            onClick={() => {
              toggleView(currentMod.id);
              onClose();
            }}
          >
            {isUserViewForced ? (
              <>
                <Shield className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1">{t('menuBar.adminView')}</span>
              </>
            ) : (
              <>
                <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1">{t('menuBar.userView')}</span>
              </>
            )}
          </MenuItem>
        </>
      )}

      {/* Bottom panel tabs — surfaced in classic mode since there's no bottom panel */}
      {bottomTabItems.length > 0 && (
        <>
          {(menuActions.length > 0 || hasAdminView) && <MenuSeparator />}
          {bottomTabItems.map((tab) => (
            <MenuItem
              key={tab.id}
              onClick={() => {
                setBottomActiveTab(tab.id);
                setBottomVisible(true);
                onClose();
              }}
            >
              <DynamicIcon name={tab.icon} className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="flex-1">{t(tab.labelKey)}</span>
            </MenuItem>
          ))}
        </>
      )}
    </>
  );
}
