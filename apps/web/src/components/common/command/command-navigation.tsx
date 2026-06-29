import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Clock, FlaskConical, Home, Pin, Settings, User } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { ModuleIcon } from '@/components/ui/module-icon';
import type { ModuleDefinition } from '@/lib/module-registry';
import { registry } from '@/lib/module-registry';
import { useAuthStore } from '@/stores';
import { useModuleAccessStore } from '@/stores/module-access-store';
import type { PanelZone } from '@/stores/panel-registry-store';
import type { RecentModule } from '@/stores/workspace-store';

import { CommandGroup, CommandItem } from './command-item';
import { useCommandKeywords } from './use-command-keywords';

// ═══════════════════════════════════════════════════════════════════════════
// Navigation sections: Pinned, Recent, Recent Actions, Navigation, Modules
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleInfo {
  moduleKey: string;
  /** Module KIND (AgDR-0224 / LOCAL-0031) — `product` surfaces group under
   * "Modules"; system / cross-cutting / shared-service surfaces group under
   * "Utilities" instead of being presented as products (issue #163). */
  kind: ModuleDefinition['kind'];
  title: string;
  icon: string;
  svgIcon?: string;
  description: string;
  routePath: string;
}

interface PinnedInfo {
  path: string;
  module?: ModuleInfo;
  recent?: RecentModule;
}

export interface CommandNavigationProps {
  showNavigation: boolean;
  /** Empty "home" view (mixed mode, no query): show only the personalised
   * shortlist (pinned/recent/recent actions), hide the full catalogue. */
  isEmptyHome: boolean;
  pinnedWithInfo: PinnedInfo[];
  recentModules: RecentModule[];
  modules: ModuleInfo[];
  pinnedModules: string[];
  language: string;
  handleNavigate: (path: string, recentInfo?: { title: string; icon: string }) => void;
  handleToggleTheme: () => void;
  handleLanguageChange: (lang: string) => void;
  toggleTabBar: () => void;
  toggleZone: (zone: PanelZone) => void;
  toggleActivityBar: () => void;
  toggleActivityPanel: (panelId: string) => void;
  toggleFocusMode: () => void;
  close: () => void;
}

export function CommandNavigation({
  showNavigation,
  isEmptyHome,
  pinnedWithInfo,
  recentModules,
  modules,
  pinnedModules,
  language,
  handleNavigate,
  handleToggleTheme,
  handleLanguageChange,
  toggleTabBar,
  toggleZone,
  toggleActivityBar,
  toggleActivityPanel,
  toggleFocusMode,
  close,
}: Readonly<CommandNavigationProps>) {
  const { t } = useTranslation();
  const { keywordHome, keywordAtlas, keywordLab, keywordProfile, keywordSettings } =
    useCommandKeywords();

  const accessibleKeys = useModuleAccessStore((s) => s.accessibleKeys);
  const accessLoaded = useModuleAccessStore((s) => s.loaded);
  const isGuest = useAuthStore((s) => s.user?.role === 'GUEST');

  // Resolve the note-taking activity panel from the registry instead of
  // hardcoding the module id 'notes' (#304) — core never names a module. The
  // panel is identified by the capability it renders ('notebook-pen'); its id is
  // `panel.id ?? module.id` (matching command-actions.tsx + app-panel-bridge).
  const notesPanel = registry
    .getActivityPanels()
    .find(({ panel }) => panel.icon === 'notebook-pen');
  const notesPanelId = notesPanel ? (notesPanel.panel.id ?? notesPanel.module.id) : null;

  // Discover all sections from registered modules
  const moduleSections = useMemo(() => {
    return registry
      .getSections()
      .filter((entry) => !accessLoaded || accessibleKeys.has(entry.module.moduleKey))
      .filter((entry) => !isGuest || entry.module.guestAccess === 'read')
      .flatMap((entry) =>
        entry.sections.map((section) => ({
          key: `${entry.module.id}--${section.id}`,
          label: t(section.labelKey),
          icon: section.icon,
          moduleLabel: t(entry.module.translationKey),
          moduleIcon: entry.module.icon,
          path: `/${entry.module.route.path}#${section.id}`,
          keywords: section.keywords ?? [],
        })),
      );
  }, [accessibleKeys, accessLoaded, isGuest, t]);

  return (
    <>
      {/* Pinned Modules */}
      {showNavigation && pinnedWithInfo.length > 0 && (
        <CommandGroup heading={t('commandPalette.pinned')}>
          {pinnedWithInfo.map(({ path, module, recent }) => (
            <CommandItem
              key={path}
              icon={<Pin className="h-4 w-4" />}
              onSelect={() => handleNavigate(path)}
              keywords={[module?.title ?? recent?.title ?? '', t('commandPalette.keywords.pinned')]}
            >
              <span className="flex items-center gap-2">
                {module?.icon && (
                  <ModuleIcon icon={module.icon} svgIcon={module.svgIcon} className="h-4 w-4" />
                )}
                {module?.title ?? recent?.title ?? path}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {/* Recent (navigation + actions) */}
      {showNavigation && recentModules.some((r) => r.type !== 'action') && (
        <CommandGroup heading={t('commandPalette.recent')}>
          {recentModules
            .filter((r) => r.type !== 'action')
            .slice(0, 5)
            .map((recent) => (
              <CommandItem
                key={recent.path}
                icon={<Clock className="h-4 w-4" />}
                onSelect={() => handleNavigate(recent.path)}
                keywords={[recent.title, t('commandPalette.keywords.recent')]}
              >
                <span className="flex items-center gap-2">
                  <DynamicIcon name={recent.icon} className="h-4 w-4" />
                  {recent.title}
                </span>
              </CommandItem>
            ))}
        </CommandGroup>
      )}

      {/* Recent actions — visible in mixed AND command mode */}
      {recentModules.some((r) => r.type === 'action') && (
        <CommandGroup heading={t('commandPalette.recentActions')}>
          {recentModules
            .filter((r) => r.type === 'action')
            .slice(0, 5)
            .map((recent) => (
              <CommandItem
                key={recent.path}
                icon={<Clock className="h-4 w-4" />}
                onSelect={() => {
                  if (recent.path === '__action:theme') {
                    handleToggleTheme();
                    return;
                  }
                  if (recent.path === '__action:language') {
                    handleLanguageChange(language === 'fr' ? 'en' : 'fr');
                    return;
                  }
                  if (recent.path === '__action:tabbar') {
                    toggleTabBar();
                    close();
                    return;
                  }
                  if (recent.path === '__action:sidebar') {
                    toggleZone('activity-panel');
                    close();
                    return;
                  }
                  if (recent.path === '__action:activitybar') {
                    toggleActivityBar();
                    close();
                    return;
                  }
                  if (recent.path === '__action:filters-panel') {
                    toggleActivityPanel('tools');
                    close();
                    return;
                  }
                  if (recent.path === '__action:notes-panel') {
                    if (notesPanelId) toggleActivityPanel(notesPanelId);
                    close();
                    return;
                  }
                  if (recent.path === '__action:focusmode') {
                    toggleFocusMode();
                    close();
                    return;
                  }
                  close();
                }}
                keywords={[recent.title, t('commandPalette.keywords.recent')]}
              >
                <span className="flex items-center gap-2">
                  <DynamicIcon name={recent.icon} className="h-4 w-4" />
                  {recent.title}
                </span>
              </CommandItem>
            ))}
        </CommandGroup>
      )}

      {/* Navigation — part of the full catalogue, hidden on the empty home */}
      {showNavigation && !isEmptyHome && (
        <CommandGroup heading={t('commandPalette.navigation')}>
          <CommandItem
            icon={<Home className="h-4 w-4" />}
            onSelect={() => handleNavigate('/')}
            keywords={keywordHome}
          >
            {t('common.home')}
          </CommandItem>
          <CommandItem
            icon={<BookOpen className="h-4 w-4" />}
            onSelect={() => handleNavigate('/atlas')}
            keywords={keywordAtlas}
          >
            {t('atlas.title')}
          </CommandItem>
          <CommandItem
            icon={<FlaskConical className="h-4 w-4" />}
            onSelect={() => handleNavigate('/lab')}
            keywords={keywordLab}
          >
            {t('home.huginLab')}
          </CommandItem>
          <CommandItem
            icon={<User className="h-4 w-4" />}
            onSelect={() => handleNavigate('/profile', { title: t('profile.title'), icon: 'user' })}
            keywords={keywordProfile}
          >
            {t('profile.title')}
          </CommandItem>
          <CommandItem
            icon={<Settings className="h-4 w-4" />}
            onSelect={() =>
              handleNavigate('/settings', { title: t('settingsPage.title'), icon: 'settings' })
            }
            keywords={keywordSettings}
          >
            {t('settingsPage.title')}
          </CommandItem>
        </CommandGroup>
      )}

      {/* Catalogue (excluding pinned & recent to avoid duplicates) — hidden on the
          empty home. Split by KIND (AgDR-0224 §3 / LOCAL-0031, issue #163): only
          `product` surfaces are "Modules"; system / cross-cutting / shared-service
          surfaces (signet, annotation, archive, notifications…) are listed for
          discoverability but under a distinct "Utilities" group, never presented
          as products. */}
      {showNavigation &&
        !isEmptyHome &&
        modules.length > 0 &&
        (() => {
          const pinnedPaths = new Set(pinnedModules);
          const recentPaths = new Set(recentModules.slice(0, 5).map((r) => r.path));
          const filtered = modules.filter((module) => {
            const path = module.routePath.startsWith('/')
              ? module.routePath
              : `/${module.routePath}`;
            return !pinnedPaths.has(path) && !recentPaths.has(path);
          });
          const renderItem = (module: ModuleInfo) => (
            <CommandItem
              key={module.moduleKey}
              icon={<ModuleIcon icon={module.icon} svgIcon={module.svgIcon} className="h-4 w-4" />}
              onSelect={() =>
                handleNavigate(
                  module.routePath.startsWith('/') ? module.routePath : `/${module.routePath}`,
                )
              }
              keywords={[module.title, module.moduleKey, module.description || '']}
            >
              {module.title}
            </CommandItem>
          );
          const products = filtered.filter((m) => m.kind === 'product');
          const utilities = filtered.filter((m) => m.kind !== 'product');
          return (
            <>
              {products.length > 0 && (
                <CommandGroup heading={t('commandPalette.modules')}>
                  {products.map(renderItem)}
                </CommandGroup>
              )}
              {utilities.length > 0 && (
                <CommandGroup heading={t('commandPalette.utilities')}>
                  {utilities.map(renderItem)}
                </CommandGroup>
              )}
            </>
          );
        })()}

      {/* ── SECTIONS (from modules using SectionsLayout) ── catalogue, hidden on
          the empty home */}
      {!isEmptyHome && moduleSections.length > 0 && (
        <CommandGroup heading={t('commandPalette.sections')}>
          {moduleSections.map((section) => (
            <CommandItem
              key={section.key}
              icon={<DynamicIcon name={section.icon} className="h-4 w-4" />}
              onSelect={() => handleNavigate(section.path)}
              keywords={[section.label, section.moduleLabel, ...section.keywords]}
            >
              <span className="flex items-center gap-2">
                {section.label}
                <span className="text-[10px] text-muted-foreground/60">{section.moduleLabel}</span>
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </>
  );
}
