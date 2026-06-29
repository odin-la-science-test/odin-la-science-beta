import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { ChevronRight, Loader2, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import type { ModuleType } from '@/api';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { type HubModule, useGuestGuard, useHubModules } from '@/hooks';
import { HUGIN_PRIMARY, MUNIN_PRIMARY } from '@/lib/accent-colors';
import { registry } from '@/lib/module-registry';
import { isRouteActive } from '@/lib/route-active';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// PLATFORM MEGA MENU - Dropdown listing all modules for a platform
//
// Appears when hovering the Atlas or Lab icon in the Activity Bar.
// Fetches modules from the API and shows them with icon + title + description.
// Locked modules are shown but greyed out.
// ═══════════════════════════════════════════════════════════════════════════

interface PlatformMegaMenuProps {
  /** The platform type */
  platform: 'atlas' | 'lab';
  /** The trigger element (the activity bar icon button) */
  children: ReactNode;
  /** Whether the trigger icon is currently active (route match) */
  isActive: boolean;
}

const getPlatformConfig = () =>
  ({
    atlas: {
      type: 'MUNIN_ATLAS' satisfies ModuleType,
      titleKey: 'atlas.title',
      subtitleKey: 'atlas.subtitle',
      accentColor: MUNIN_PRIMARY,
      path: '/atlas',
      logo: '/logos/munin.svg',
    },
    lab: {
      type: 'HUGIN_LAB' satisfies ModuleType,
      titleKey: 'lab.title',
      subtitleKey: 'lab.subtitle',
      accentColor: HUGIN_PRIMARY,
      path: '/lab',
      logo: '/logos/hugin.svg',
    },
  }) as const;

export function PlatformMegaMenu({ platform, children }: Readonly<PlatformMegaMenuProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const config = getPlatformConfig()[platform];
  const density = useThemeStore((s) => s.density);
  const { isGuest } = useGuestGuard();

  const [open, setOpen] = useState(false);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch modules only when menu is shown (or about to be shown)
  const { data: modules, isLoading } = useHubModules(config.type);

  // ─── Hover logic with delay ───
  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    hoverTimeoutRef.current = setTimeout(() => setOpen(true), 200);
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    closeTimeoutRef.current = setTimeout(() => setOpen(false), 250);
  };

  // ─── Keyboard / focus logic ───
  const handleFocus = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpen(true);
  };

  const handleBlur = (e: { currentTarget: Element; relatedTarget: EventTarget | null }) => {
    if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) {
      closeTimeoutRef.current = setTimeout(() => setOpen(false), 250);
    }
  };

  const handleKeyDown = (e: { key: string }) => {
    if (e.key === 'Escape') setOpen(false);
  };

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const handleNavigateModule = (routePath: string) => {
    void navigate(routePath);
    setOpen(false);
  };

  const handleNavigatePlatform = () => {
    void navigate(config.path);
    setOpen(false);
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- hover/focus popover wrapper, not a control: the interactive trigger is {children}; this div only coordinates mouseenter/leave/focus/blur/keydown for the mega-menu
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      {/* ─── Original activity bar icon (trigger) ─── */}
      {children}

      {/* ─── Mega menu panel ─── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: -4, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={cn(
              'absolute top-0 left-full z-50 ml-1.5',
              'max-w-[320px] min-w-[280px]',
              'rounded-xl border border-border/50',
              // Tier-4 floating menu (no scrim) → glass-popover, not glass-overlay
              // (AgDR-0037). A no-scrim translucent overlay is illegible over busy
              // content; this matches the cluster menus (Manage/Account/Utilities).
              'glass-popover shadow-xl',
              'overflow-hidden',
            )}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* ─── Header ─── */}
            <button
              onClick={handleNavigatePlatform}
              className={cn(
                'flex w-full items-center gap-3 px-3 py-2.5',
                'border-b border-border/30 transition-colors',
                'cursor-pointer text-left hover:bg-muted/30',
              )}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${config.accentColor}20` }}
              >
                <img
                  src={config.logo}
                  alt=""
                  aria-hidden
                  className={density === 'compact' ? 'h-3.5 w-3.5' : 'h-4 w-4'}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className="truncate text-sm font-semibold"
                  style={{ color: config.accentColor }}
                >
                  {t(config.titleKey)}
                </div>
                <div className="truncate text-[10px] text-muted-foreground">
                  {t(config.subtitleKey)}
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
            </button>

            {/* ─── Module list ─── */}
            <div className="max-h-[360px] scrollbar-thin overflow-y-auto py-1">
              {isLoading && (
                <div className="flex items-center justify-center py-6 text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span className="text-xs">{t('common.loading')}</span>
                </div>
              )}

              {!isLoading && (!modules || modules.length === 0) && (
                <div className="py-6 text-center text-xs text-muted-foreground/60">
                  {t('megaMenu.noModules')}
                </div>
              )}

              {!isLoading &&
                modules?.map((mod, index) => {
                  const regMod = registry.getByModuleKey(mod.moduleKey);
                  return (
                    <ModuleMenuItem
                      key={mod.moduleKey}
                      module={mod}
                      isLocked={mod.locked || (isGuest && regMod?.guestAccess !== 'read')}
                      isCurrentRoute={isRouteActive(location.pathname, mod.routePath)}
                      accentColor={config.accentColor}
                      delay={index * 30}
                      onNavigate={handleNavigateModule}
                    />
                  );
                })}
            </div>

            {/* ─── Footer ─── */}
            {(modules?.length ?? 0) > 0 && (
              <div className="border-t border-border/30 px-3 py-1.5">
                <span className="text-[10px] text-muted-foreground/50">
                  {t('megaMenu.moduleCount', { count: modules?.length ?? 0 })}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Module menu item ───

interface ModuleMenuItemProps {
  module: HubModule;
  isLocked: boolean;
  isCurrentRoute: boolean;
  accentColor: string;
  delay: number;
  onNavigate: (path: string) => void;
}

function ModuleMenuItem({
  module,
  isLocked,
  isCurrentRoute,
  accentColor,
  delay,
  onNavigate,
}: Readonly<ModuleMenuItemProps>) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15, delay: delay / 1000 }}
      onClick={() => !isLocked && onNavigate(module.routePath)}
      disabled={isLocked}
      className={cn(
        'flex w-full items-center gap-2.5 px-3 py-2 text-left',
        'group/item transition-colors duration-100',
        isLocked ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:bg-muted/40',
        isCurrentRoute && !isLocked && 'bg-muted/30',
      )}
    >
      {/* Active indicator */}
      <div
        className={cn(
          'h-6 w-[2px] shrink-0 rounded-full transition-colors',
          isCurrentRoute ? 'opacity-100' : 'opacity-0 group-hover/item:opacity-40',
        )}
        style={{ backgroundColor: accentColor }}
      />

      {/* Module icon */}
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors',
          isCurrentRoute ? 'bg-muted/60' : 'bg-muted/30 group-hover/item:bg-muted/50',
        )}
      >
        <DynamicIcon name={module.icon} className="h-3.5 w-3.5 text-foreground/70" />
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            'truncate text-xs font-medium',
            isCurrentRoute ? 'text-foreground' : 'text-foreground/80',
          )}
        >
          {module.title}
        </div>
        {module.description && (
          <div className="truncate text-[10px] leading-tight text-muted-foreground/60">
            {module.description}
          </div>
        )}
      </div>

      {/* Lock icon */}
      {isLocked && <Lock className="h-3 w-3 shrink-0 text-muted-foreground/40" />}
    </motion.button>
  );
}
