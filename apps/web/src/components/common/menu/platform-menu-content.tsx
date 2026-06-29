import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { Check, Loader2, Lock } from 'lucide-react';

import { ModuleIcon } from '@/components/ui/module-icon';
import { type HubModule, useGuestGuard, useHubModules } from '@/hooks';
import { registry } from '@/lib/module-registry';
import { getModuleCategoryLabelKey, sortByCategory } from '@/lib/module-registry/types';
import { isRouteActive } from '@/lib/route-active';

import { MenuItem, MenuSeparator, MenuSubMenu } from './menu-primitives';
import type { PlatformMenuContentProps } from './types';

// ─── Grouped module list by category (nested submenus) ───

interface GroupedModuleListProps {
  modules: HubModule[] | undefined;
  isGuest: boolean;
  location: { pathname: string };
  onNav: (path: string) => void;
}

function GroupedModuleList({
  modules,
  isGuest,
  location,
  onNav,
}: Readonly<GroupedModuleListProps>) {
  const { t } = useTranslation();

  const groupedModules = useMemo(() => {
    if (!modules) return [];
    const groups = new Map<string, HubModule[]>();
    for (const mod of modules) {
      const regMod = registry.getByModuleKey(mod.moduleKey);
      const cat = regMod?.category ?? 'other';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(mod);
    }
    return sortByCategory(Array.from(groups.entries()));
  }, [modules]);

  return (
    <>
      {groupedModules.map(([category, mods]) => (
        <MenuSubMenu key={category} label={t(getModuleCategoryLabelKey(category))}>
          {mods.map((mod) => {
            const regMod = registry.getByModuleKey(mod.moduleKey);
            const isLocked = mod.locked || (isGuest && regMod?.guestAccess !== 'read');
            const isCurrent = isRouteActive(location.pathname, mod.routePath);

            return (
              <MenuItem
                key={mod.moduleKey}
                onClick={() => !isLocked && onNav(mod.routePath)}
                isActive={isCurrent}
                disabled={isLocked}
              >
                <ModuleIcon
                  icon={mod.icon}
                  svgIcon={regMod?.svgIcon}
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  noScale
                />
                <span className="truncate">{mod.title}</span>
                {isLocked && <Lock className="ml-auto h-3 w-3 shrink-0 text-muted-foreground/40" />}
                {isCurrent && !isLocked && (
                  <Check className="ml-auto h-3 w-3 shrink-0 text-primary" />
                )}
              </MenuItem>
            );
          })}
        </MenuSubMenu>
      ))}
    </>
  );
}

export function PlatformMenuContent({
  type,
  accentColor,
  onClose,
}: Readonly<PlatformMenuContentProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isGuest } = useGuestGuard();
  const { data: modules, isLoading } = useHubModules(type);

  const platformPath = type === 'MUNIN_ATLAS' ? '/atlas' : '/lab';
  const platformTitle = type === 'MUNIN_ATLAS' ? t('atlas.title') : t('lab.title');

  const handleNav = (path: string) => {
    void navigate(path);
    onClose();
  };

  return (
    <>
      {/* Platform header — navigates to platform page */}
      <MenuItem
        onClick={() => handleNav(platformPath)}
        isActive={location.pathname === platformPath}
        className="font-medium"
        accentColor={accentColor}
      >
        <span style={{ color: accentColor }}>{platformTitle}</span>
        <span className="ml-auto text-[10px] text-muted-foreground/50">{t('menuBar.viewAll')}</span>
      </MenuItem>

      <MenuSeparator />

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-4 text-muted-foreground">
          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
          <span className="text-xs">{t('common.loading')}</span>
        </div>
      )}

      {/* Empty */}
      {!isLoading && (!modules || modules.length === 0) && (
        <div className="py-4 text-center text-xs text-muted-foreground/60">
          {t('megaMenu.noModules')}
        </div>
      )}

      {/* Module list grouped by category */}
      {!isLoading && (
        <GroupedModuleList
          modules={modules}
          isGuest={isGuest}
          location={location}
          onNav={handleNav}
        />
      )}
    </>
  );
}
