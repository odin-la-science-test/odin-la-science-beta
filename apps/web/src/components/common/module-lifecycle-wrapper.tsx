import { type ReactNode, useEffect } from 'react';

import { logger } from '@/lib/logger';
import { registry } from '@/lib/module-registry';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';
import { useProgressStore } from '@/stores/progress-store';

interface Props {
  moduleId: string;
  children: ReactNode;
}

export function ModuleLifecycleWrapper({ moduleId, children }: Readonly<Props>) {
  const moduleDef = registry.getById(moduleId);
  const lifecycle = moduleDef?.lifecycle;

  useEffect(() => {
    useProgressStore.getState().trackModuleVisit(moduleId);

    if (!lifecycle?.onActivate) return;
    logger.debug(`[lifecycle] Activating module "${moduleId}"`);
    const cleanup = lifecycle.onActivate();
    return () => {
      if (typeof cleanup === 'function') cleanup();
      lifecycle.onDeactivate?.();
      logger.debug(`[lifecycle] Deactivated module "${moduleId}"`);
    };
  }, [moduleId]); // eslint-disable-line react-hooks/exhaustive-deps -- lifecycle is stable per module

  // Auto-register bottom panel tabs declared in the module definition
  useEffect(() => {
    const tabs = moduleDef?.bottomPanelTabs;
    if (!moduleDef || !tabs?.length) return;

    const { registerTab, unregisterModule } = useBottomPanelStore.getState();
    tabs.forEach((tab) => registerTab(tab));

    return () => {
      unregisterModule(moduleDef.moduleKey);
    };
  }, [moduleId]); // eslint-disable-line react-hooks/exhaustive-deps -- moduleDef is stable per module

  return <>{children}</>;
}
