import { type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ArrowLeft, Check, type LucideIcon, MoreVertical, SlidersHorizontal } from 'lucide-react';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButtonWithTooltip,
} from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';

import { useModuleLayout } from './module-layout-context';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE HEADER - Mobile-only action bar (lg:hidden)
//
// Reads module-toolbar-store to generically render module actions.
// Layout:
//   [← Back]  [Icon Title]  ...  [Toolbar btns] [⋮ overflow]
//
// The overflow ⋮ menu combines:
//   1. Custom mobileMenuItems (module-specific, e.g. "New Ticket")
//   2. Module actions from toolbar-store with mobile=true
//
// Toolbar buttons (e.g. filter toggle) appear as icons to the left of ⋮.
// ═══════════════════════════════════════════════════════════════════════════

export interface MobileMenuItem {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}

interface ModuleHeaderProps {
  /** Module title — shown only on mobile (desktop uses breadcrumbs) */
  title: string;
  /** Lucide icon name (kebab-case) — shown only on mobile */
  iconName?: string;
  /** Mobile back navigation target */
  backTo?: string;
  /** Extra elements before sidebar toggle */
  leftActions?: ReactNode;
  className?: string;
  /** Extra items for the overflow menu (module-specific) */
  mobileMenuItems?: MobileMenuItem[];
  /** Show sidebar/filter controls (default: true) */
  showFilters?: boolean;
}

export function ModuleHeader({
  title,
  iconName,
  backTo = '/atlas',
  leftActions,
  className,
  mobileMenuItems,
  showFilters = true,
}: Readonly<ModuleHeaderProps>) {
  const { t } = useTranslation();
  const { sidebarOpen, setSidebarOpen } = useModuleLayout();
  const d = useDensity();

  // Read module actions from the store (generic, no prop-drilling)
  const toolbar = useModuleToolbarStore((s) => s.registration);
  // Mobile has no bottom-panel bar, so the registered bottom-panel tabs are
  // surfaced in this ⋮ overflow — parity with the classic ⋯ menu so they are
  // not silently dead on mobile (AgDR-LOCAL-0005 shell-parity contract).
  const dynamicTabs = useBottomPanelStore((s) => s.dynamicTabs);
  const setBottomActiveTab = useBottomPanelStore((s) => s.setActiveTab);
  const setBottomVisible = useBottomPanelStore((s) => s.setVisible);
  // Only openable tabs surface here (AgDR-LOCAL-0026): contextual/selection-driven
  // tabs (comparison) are opened by their selection action, never as an opener.
  const openableTabs = dynamicTabs.filter((t) => t.context !== 'selection');

  let headerSizeClass: string;
  if (d.density === 'compact') headerSizeClass = 'h-8 px-2';
  else if (d.density === 'comfortable') headerSizeClass = 'h-11 px-4';
  else headerSizeClass = 'h-9 px-3';

  // Filter actions for mobile overflow menu
  const mobileActions = toolbar?.actions.filter((a) => a.mobile) ?? [];
  const hasOverflowItems =
    Boolean(mobileMenuItems?.length) || mobileActions.length > 0 || openableTabs.length > 0;

  return (
    <div className={cn('w-full shrink-0 border-b border-border/30 lg:hidden', className)}>
      <div className={cn('flex items-center justify-between', headerSizeClass)}>
        {/* ── Left: Back + Title ── */}
        <div className="flex min-w-0 items-center gap-1">
          <Link
            to={backTo}
            aria-label={t('common.back')}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="mr-2 flex min-w-0 items-center gap-2">
            {iconName && (
              <DynamicIcon
                name={iconName}
                className="h-4 w-4 shrink-0 text-foreground"
                strokeWidth={1.5}
              />
            )}
            <span className="truncate text-sm font-semibold">{title}</span>
          </div>
          {leftActions}
        </div>

        {/* ── Right: Custom actions + Filter toggle + Overflow ── */}
        <div className="flex shrink-0 items-center gap-0.5">
          {/* Filter / sidebar toggle */}
          {showFilters && (
            <IconButtonWithTooltip
              icon={<SlidersHorizontal className="h-4 w-4 text-muted-foreground" />}
              tooltip={t('activityBar.modulePanel')}
              onClick={() => setSidebarOpen(!sidebarOpen)}
            />
          )}

          {/* Overflow ⋮ menu — Custom items + module actions */}
          {hasOverflowItems && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={t('common.more')}
                >
                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {/* Custom module items (e.g. "New Ticket" on mobile) */}
                {mobileMenuItems && mobileMenuItems.length > 0 && (
                  <>
                    {mobileMenuItems.map((item, index) => {
                      const ItemIcon = item.icon;
                      return (
                        <DropdownMenuItem key={index} onClick={item.onClick}>
                          <ItemIcon className="mr-2 h-4 w-4" />
                          <span>{item.label}</span>
                        </DropdownMenuItem>
                      );
                    })}
                    {mobileActions.length > 0 && <DropdownMenuSeparator />}
                  </>
                )}

                {/* Generic module actions from toolbar store */}
                {mobileActions.map((action, index) => {
                  const isActive = action.isActive?.() ?? false;
                  const isDisabled = action.isDisabled?.() ?? false;

                  return (
                    <span key={action.id}>
                      {action.separator && index > 0 && <DropdownMenuSeparator />}
                      <DropdownMenuItem onClick={action.action} disabled={isDisabled}>
                        <DynamicIcon
                          name={action.icon}
                          className={cn('mr-2 h-4 w-4', isActive ? 'text-primary' : '')}
                        />
                        <span>{t(action.labelKey)}</span>
                        {isActive && (
                          <span className="ml-auto">
                            <Check className="h-4 w-4 text-primary" strokeWidth={2} />
                          </span>
                        )}
                      </DropdownMenuItem>
                    </span>
                  );
                })}

                {/* Bottom-panel tabs — mobile has no bottom bar, so surface the
                    registered tabs here (parity with the classic ⋯ menu,
                    AgDR-LOCAL-0005). Opens the slide-up BottomPanelOverlay. */}
                {openableTabs.length > 0 && (
                  <>
                    {(Boolean(mobileMenuItems?.length) || mobileActions.length > 0) && (
                      <DropdownMenuSeparator />
                    )}
                    {openableTabs.map((tab) => (
                      <DropdownMenuItem
                        key={tab.id}
                        onClick={() => {
                          setBottomActiveTab(tab.id);
                          setBottomVisible(true);
                        }}
                      >
                        <DynamicIcon name={tab.icon} className="mr-2 h-4 w-4" />
                        <span>{t(tab.labelKey)}</span>
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </div>
  );
}
