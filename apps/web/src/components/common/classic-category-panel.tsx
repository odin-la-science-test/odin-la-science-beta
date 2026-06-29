import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { ChevronLeft } from 'lucide-react';

import { ModuleIcon } from '@/components/ui/module-icon';
import { registry } from '@/lib/module-registry';
import { getModuleCategoryLabelKey } from '@/lib/module-registry/types';
import { isRouteActive } from '@/lib/route-active';
import { cn } from '@/lib/utils';
import { useModuleAccessStore } from '@/stores';
import { useClassicSidebarStore } from '@/stores/classic-sidebar-store';

// ═══════════════════════════════════════════════════════════════════════════
// CLASSIC CATEGORY PANEL — Slides in beside the sidebar when a category
// is selected, showing its modules. Closes on navigation or back button.
// ═══════════════════════════════════════════════════════════════════════════

export function ClassicCategoryPanel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedCategory, setSelectedCategory } = useClassicSidebarStore();

  const accessibleKeys = useModuleAccessStore((s) => s.accessibleKeys);
  const accessLoaded = useModuleAccessStore((s) => s.loaded);

  const modules = useMemo(() => {
    if (!selectedCategory) return [];
    return registry
      .getByPlatform(selectedCategory.platform)
      .filter((m) => !accessLoaded || accessibleKeys.has(m.moduleKey))
      .filter((m) => (m.category ?? 'other') === selectedCategory.category);
  }, [selectedCategory, accessibleKeys, accessLoaded]);

  const handleNavigate = (path: string) => {
    void navigate(path);
    setSelectedCategory(null);
  };

  const isOpen = selectedCategory !== null;

  return (
    <div
      className={cn(
        'hidden flex-col overflow-hidden surface-low transition-[width] duration-200 ease-out lg:flex',
        isOpen && 'border-l border-border/30',
        isOpen ? 'w-52' : 'w-0',
      )}
    >
      {isOpen && (
        <>
          {/* Header */}
          <div className="flex h-10 shrink-0 items-center gap-1.5 px-3">
            <button
              onClick={() => setSelectedCategory(null)}
              aria-label={t('common.back')}
              className="flex h-6 w-6 items-center justify-center rounded-md text-foreground/50 transition-colors hover:bg-muted/50 hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="truncate text-xs font-semibold tracking-wider text-foreground/60 uppercase">
              {t(getModuleCategoryLabelKey(selectedCategory.category))}
            </span>
          </div>

          {/* Module list */}
          <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
            {modules.map((mod) => {
              const path = `/${mod.route.path}`;
              const isActive = isRouteActive(location.pathname, path);
              return (
                <button
                  key={mod.id}
                  onClick={() => handleNavigate(path)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors duration-200',
                    isActive
                      ? 'bg-primary/10 font-medium text-foreground'
                      : 'text-foreground/70 hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  <ModuleIcon icon={mod.icon} svgIcon={mod.svgIcon} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t(mod.translationKey)}</span>
                </button>
              );
            })}
          </nav>
        </>
      )}
    </div>
  );
}
