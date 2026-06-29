import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { SidebarPortalZone } from '@/components/common/sidebar-portal-zone';
import type { PanelZone } from '@/stores/panel-registry/types';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

// ═══════════════════════════════════════════════════════════════════════════
// PANEL RENDERER COMPONENTS — Shared components used by usePanelRenderer
//
// Separated from app-panel-bridge.tsx to satisfy react-refresh/only-export-components
// (hooks and components must not be exported from the same file).
// ═══════════════════════════════════════════════════════════════════════════

export function PanelFallback() {
  const { t } = useTranslation();
  return <div className="p-4 text-xs text-muted-foreground">{t('common.loading')}</div>;
}

export function PortalPanelContent({
  panelId,
  panel,
}: Readonly<{
  panelId: string;
  panel: {
    moduleKey?: string;
    label: string;
    accentColor?: string;
    zone: PanelZone;
    editorGroupId?: string;
  };
}>) {
  const setPortalTarget = usePanelRegistryStore((s) => s.setPortalTarget);
  const removeFromZone = usePanelRegistryStore((s) => s.removeFromZone);
  const groupId = panel.editorGroupId ?? 'main';

  const handleSetPortalTarget = useCallback(
    (el: HTMLDivElement | null, gid: string) => {
      setPortalTarget(panelId, gid, el);
    },
    [panelId, setPortalTarget],
  );

  const handleClose = useCallback(() => {
    removeFromZone(panel.zone, panelId);
  }, [panel.zone, panelId, removeFromZone]);

  const registration = {
    moduleKey: panel.moduleKey ?? '',
    moduleTitle: panel.label,
    accentColor: panel.accentColor ?? '',
  };

  return (
    <SidebarPortalZone
      groupId={groupId}
      registration={registration}
      setPortalTarget={handleSetPortalTarget}
      onClose={handleClose}
      portalClassName="flex flex-col"
    />
  );
}
