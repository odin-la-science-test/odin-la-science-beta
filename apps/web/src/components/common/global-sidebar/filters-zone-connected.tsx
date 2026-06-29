import { useCallback } from 'react';

import { SidebarPortalZone } from '@/components/common/sidebar-portal-zone';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

/**
 * Thin connector: reads the filter registration from panel-registry-store
 * and passes it to the generic SidebarPortalZone.
 */
export function FiltersZoneConnected({
  groupId,
  hideModuleHeader = false,
  tabsMode = false,
}: Readonly<{
  groupId: string;
  hideModuleHeader?: boolean;
  tabsMode?: boolean;
}>) {
  const registration = usePanelRegistryStore((s) => s.getFiltersRegistration(groupId));
  const setPortalTarget = usePanelRegistryStore((s) => s.setPortalTarget);
  const hideGroup = usePanelRegistryStore((s) => s.hideFilterGroup);

  const handleSetPortalTarget = useCallback(
    (el: HTMLDivElement | null, gid: string) => {
      setPortalTarget('tools', gid, el);
    },
    [setPortalTarget],
  );

  const handleClose = useCallback(() => {
    hideGroup(groupId);
  }, [hideGroup, groupId]);

  const showClose = registration && !tabsMode;

  return (
    <SidebarPortalZone
      groupId={groupId}
      registration={registration}
      setPortalTarget={handleSetPortalTarget}
      onClose={showClose ? handleClose : undefined}
      hideModuleHeader={hideModuleHeader}
      portalClassName="overflow-y-auto p-3 space-y-2"
    />
  );
}
