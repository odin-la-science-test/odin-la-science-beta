import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { ChevronDown, ChevronRight, PanelLeft, PanelLeftClose, Search } from 'lucide-react';

import { BetaBadge } from '@/components/common/beta-badge';
import { NavItem, ScrollFadeNav } from '@/components/common/classic-sidebar-parts';
import { Logo } from '@/components/common/logo';
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { ModuleIcon } from '@/components/ui/module-icon';
import { type ModuleDefinition, registry } from '@/lib/module-registry';
import {
  getModuleCategoryLabelKey,
  getModuleCategorySvgIcon,
  sortByCategory,
} from '@/lib/module-registry/types';
import { isRouteActive } from '@/lib/route-active';
import { cn } from '@/lib/utils';
import { useModuleAccessStore } from '@/stores';
import { useClassicSidebarStore } from '@/stores/classic-sidebar-store';
import { useCommandPaletteStore } from '@/stores/command-palette-store';

// ═══════════════════════════════════════════════════════════════════════════
// CLASSIC SIDEBAR — Classic SaaS navigation (Notion/Linear style)
//
// Left sidebar with modules grouped by platform, system links,
// and user avatar. Alternative to the IDE shell (activity bar + tabs).
//
// Three modes based on selectedCategory (store shared with ClassicCategoryPanel):
//   • Normal   : sidebar w-60, Atlas/Lab sections with categories + labels
//   • Drilled  : sidebar w-14, category icons only (separate panel)
//   • Collapsed: sidebar w-12, all category icons (user toggle)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Module section (Atlas / Lab) ───

interface SidebarSectionProps {
  platform: 'atlas' | 'lab';
  label: string;
  modules: ModuleDefinition[];
  sectionOpen: boolean;
  /** User toggled full collapse */
  collapsed: boolean;
  /** Category panel is open — show category icons only */
  drilled: boolean;
  currentPath: string;
  selectedCategoryKey: string | null;
  onToggle: () => void;
  onSelectCategory: (platform: 'atlas' | 'lab', category: string) => void;
}

function SidebarSection({
  platform,
  label,
  modules,
  sectionOpen,
  collapsed,
  drilled,
  currentPath,
  selectedCategoryKey,
  onToggle,
  onSelectCategory,
}: Readonly<SidebarSectionProps>) {
  const { t } = useTranslation();

  const groupedModules = useMemo(() => {
    const groups = new Map<string, ModuleDefinition[]>();
    for (const mod of modules) {
      const cat = mod.category ?? 'other';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(mod);
    }
    return sortByCategory(Array.from(groups.entries()));
  }, [modules]);

  if (modules.length === 0) return null;

  // ── Slim icon column: collapsed by user OR drilled (category panel open) ─
  if (collapsed || drilled) {
    return (
      <div>
        <div className="flex justify-center py-1">
          <div className="h-0.5 w-4 rounded-full bg-border" />
        </div>
        <div className="space-y-0.5 px-1">
          {groupedModules.map(([cat, mods]) => {
            const catSvg = getModuleCategorySvgIcon(cat, platform);
            const rep = mods[0]!;
            const isActive =
              cat === selectedCategoryKey ||
              mods.some((m) => isRouteActive(currentPath, `/${m.route.path}`));
            return (
              <NavItem
                key={cat}
                icon={
                  <ModuleIcon
                    icon={rep.icon}
                    svgIcon={catSvg ?? rep.svgIcon}
                    className="h-4 w-4 shrink-0"
                  />
                }
                label={t(getModuleCategoryLabelKey(cat))}
                active={isActive}
                collapsed
                onClick={() => onSelectCategory(platform, cat)}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // ── Expanded: category items with labels ──────────────────────────────
  return (
    <div>
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold tracking-wider text-foreground/50 uppercase transition-colors duration-200 hover:text-foreground/60"
      >
        {sectionOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {label}
      </button>

      {sectionOpen && (
        <div className="space-y-0.5 px-2">
          {groupedModules.map(([cat, mods]) => {
            const catSvg = getModuleCategorySvgIcon(cat, platform);
            const rep = mods[0]!;
            const hasActive = mods.some((m) => isRouteActive(currentPath, `/${m.route.path}`));
            return (
              <NavItem
                key={cat}
                icon={
                  <ModuleIcon
                    icon={rep.icon}
                    svgIcon={catSvg ?? rep.svgIcon}
                    className="h-4 w-4 shrink-0"
                  />
                }
                label={t(getModuleCategoryLabelKey(cat))}
                active={hasActive}
                collapsed={false}
                onClick={() => onSelectCategory(platform, cat)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main sidebar ───

export function ClassicSidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const accessibleKeys = useModuleAccessStore((s) => s.accessibleKeys);
  const accessLoaded = useModuleAccessStore((s) => s.loaded);
  const openPalette = useCommandPaletteStore((s) => s.open);

  const { selectedCategory, setSelectedCategory } = useClassicSidebarStore();

  const [collapsed, setCollapsed] = useState(false);
  const [atlasOpen, setAtlasOpen] = useState(true);
  const [labOpen, setLabOpen] = useState(true);

  const drilled = selectedCategory !== null;

  const atlasModules = useMemo(
    () =>
      registry
        .getByPlatform('atlas')
        .filter((m) => !accessLoaded || accessibleKeys.has(m.moduleKey)),
    [accessibleKeys, accessLoaded],
  );
  const labModules = useMemo(
    () =>
      registry.getByPlatform('lab').filter((m) => !accessLoaded || accessibleKeys.has(m.moduleKey)),
    [accessibleKeys, accessLoaded],
  );

  const handleSelectCategory = (platform: 'atlas' | 'lab', category: string) => {
    setSelectedCategory({ platform, category });
  };

  const drilledWidth = drilled ? 'w-14' : 'w-60';
  const sidebarWidth = collapsed ? 'w-12' : drilledWidth;

  return (
    <div
      data-tour="classic-sidebar"
      className={cn(
        'hidden flex-col surface-low transition-[width] duration-200 ease-out lg:flex',
        sidebarWidth,
      )}
    >
      {/* Header */}
      <div
        className={cn(
          'flex h-10 shrink-0 items-center',
          collapsed || drilled ? 'justify-center px-1' : 'justify-between px-3',
        )}
      >
        {!collapsed && !drilled && (
          <div className="flex items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => void navigate('/')}
                  aria-label={t('common.home')}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors duration-200 hover:bg-muted/50"
                >
                  <Logo size={22} animate={false} className="drop-shadow-none" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t('common.home')}</TooltipContent>
            </Tooltip>
            <BetaBadge />
          </div>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label={collapsed ? t('workspace.expand') : t('workspace.collapse')}
              onClick={() => {
                // One click always collapses, regardless of inner navigation state
                // (VS Code sidebar-toggle semantics): from the drilled category view,
                // un-drill AND collapse — the previous two-step (un-drill first,
                // collapse on a second click) read as "the button doesn't work".
                if (drilled) {
                  setSelectedCategory(null);
                  setCollapsed(true);
                } else {
                  setCollapsed(!collapsed);
                }
              }}
            >
              {collapsed ? (
                <PanelLeft className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {collapsed ? t('workspace.expand') : t('workspace.collapse')}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Search — hidden in drilled mode (no room) */}
      {!drilled && (
        <div
          data-tour="classic-sidebar-search"
          className={cn('shrink-0', collapsed ? 'px-1 py-1.5' : 'px-2 py-2')}
        >
          {collapsed ? (
            <NavItem
              icon={<Search className="h-4 w-4 shrink-0" />}
              label={t('settingsPage.classicSidebarSearch')}
              active={false}
              collapsed
              onClick={() => openPalette()}
            />
          ) : (
            <button
              onClick={() => openPalette()}
              className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-foreground/70 transition-colors duration-200 hover:bg-muted/50 hover:text-foreground"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="text-sm">{t('settingsPage.classicSidebarSearch')}</span>
              <kbd className="ml-auto font-mono text-[10px] text-foreground/40">⌘K</kbd>
            </button>
          )}
        </div>
      )}

      {/* Navigation */}
      <ScrollFadeNav>
        <SidebarSection
          platform="atlas"
          label={t('settingsPage.classicSidebarAtlas')}
          modules={atlasModules}
          sectionOpen={atlasOpen}
          collapsed={collapsed}
          drilled={drilled}
          currentPath={location.pathname}
          selectedCategoryKey={
            selectedCategory?.platform === 'atlas' ? selectedCategory.category : null
          }
          onToggle={() => setAtlasOpen(!atlasOpen)}
          onSelectCategory={handleSelectCategory}
        />
        <SidebarSection
          platform="lab"
          label={t('settingsPage.classicSidebarLab')}
          modules={labModules}
          sectionOpen={labOpen}
          collapsed={collapsed}
          drilled={drilled}
          currentPath={location.pathname}
          selectedCategoryKey={
            selectedCategory?.platform === 'lab' ? selectedCategory.category : null
          }
          onToggle={() => setLabOpen(!labOpen)}
          onSelectCategory={handleSelectCategory}
        />
      </ScrollFadeNav>
      {/* Account / settings / notifications moved to the header UtilityCluster
          (top-right, both modes) per AgDR-LOCAL-0024 / AgDR-0224 / LOCAL-0030. */}
    </div>
  );
}
