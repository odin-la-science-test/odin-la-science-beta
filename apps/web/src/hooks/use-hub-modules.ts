import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { ModuleType } from '@/api';
import { registry } from '@/lib/module-registry';
import { useModuleAccessStore } from '@/stores/module-access-store';

import { useModulesByType } from './use-modules';

// ═══════════════════════════════════════════════════════════════════════════
// USE HUB MODULES — Merges frontend registry (source of truth for display)
// with backend catalogue API (source of truth for business logic)
//
// Only modules registered in the frontend registry are shown.
// Unimplemented modules (no registry entry) are excluded from the hub.
// ═══════════════════════════════════════════════════════════════════════════

export interface HubModule {
  moduleKey: string;
  title: string;
  description: string;
  icon: string;
  svgIcon?: string;
  routePath: string;
  accentColor: string;
  platform: 'atlas' | 'lab' | 'system';
  price: number | null;
  locked: boolean;
  adminOnly: boolean;
  guestAccess?: 'none' | 'read';
  category?: string;
}

export function useHubModules(type: ModuleType) {
  const { t } = useTranslation();
  const { data: apiModules, isLoading, isError, refetch } = useModulesByType(type);
  const canAccess = useModuleAccessStore((s) => s.canAccess);

  const hubModules = useMemo(() => {
    if (!apiModules) return undefined;

    return apiModules
      .filter((apiMod) => {
        const regMod = registry.getByModuleKey(apiMod.moduleKey);
        return (
          canAccess(apiMod.moduleKey) &&
          // PRODUCTS only in the hub (AgDR-0224 / LOCAL-0031) — system /
          // cross-cutting / shared-service surfaces live in the utility cluster.
          regMod?.kind === 'product' &&
          // Soft-hidden modules (refonte) are retired from view, code intact.
          !regMod.hidden
        );
      })
      .map((apiMod): HubModule => {
        const regMod = registry.getByModuleKey(apiMod.moduleKey)!;
        return {
          moduleKey: apiMod.moduleKey,
          title: t(regMod.translationKey),
          description: regMod.descriptionKey ? t(regMod.descriptionKey) : '',
          icon: regMod.icon,
          svgIcon: regMod.svgIcon,
          routePath: `/${regMod.route.path}`,
          accentColor: regMod.accentColor,
          platform: regMod.platform,
          price: apiMod.price,
          locked: apiMod.locked,
          adminOnly: apiMod.adminOnly,
          guestAccess: regMod.guestAccess,
          category: regMod.category,
        };
      });
  }, [apiModules, t, canAccess]);

  return { data: hubModules, isLoading, isError, refetch };
}
