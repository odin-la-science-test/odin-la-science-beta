import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence } from 'motion/react';

import {
  BarContextMenu,
  MenuItem as BarMenuItem,
  useBarContextMenuState,
} from '@/components/common/bar-context-menu';
import { NavigationBar } from '@/components/common/navigation-bar';
import { UtilityCluster } from '@/components/common/utility-cluster';
import { HUGIN_PRIMARY, MUNIN_PRIMARY } from '@/lib/accent-colors';
import { cn } from '@/lib/utils';
import { useThemeStore, useWorkspaceStore } from '@/stores';

import { HelpMenuContent } from './help-menu-content';
import { HomeButton } from './home-button';
import { MenuDropdown } from './menu-dropdown';
import { MenuTrigger } from './menu-trigger';
import { PlatformMenuContent } from './platform-menu-content';
import type { MenuId } from './types';
import { ViewMenuContent } from './view-menu-content';

// ═══════════════════════════════════════════════════════════════════════════
// TITLE BAR — Top-level bar: menus (left) + navigation (right)
//
// Left:  Home │ Atlas │ Lab │ View │ Help
// Right: [←][→] Breadcrumbs (NavigationBar embedded)
//
// Per AgDR-LOCAL-0025 the per-module menu is NOT in the Title Bar: module
// actions live on the Module Action Band (toolbar buttons + ⋯ overflow),
// the Cmd+K palette, and right-click. The Title Bar stays app-level.
//
// Desktop only. Hidden in focus mode and minimal shell pages.
// ═══════════════════════════════════════════════════════════════════════════

export function TitleBar() {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const density = useThemeStore((s) => s.density);
  const isCompact = density === 'compact';
  const { t } = useTranslation();
  const { menuPosition, handleContextMenu, closeMenu } = useBarContextMenuState();

  // Close on click outside (bar + portalled dropdown)
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      // Don't close if clicking inside the menu bar itself
      if (barRef.current?.contains(target)) return;
      // Don't close if clicking inside a portalled dropdown
      const dropdown = document.querySelector('[data-menu-dropdown]');
      if (dropdown?.contains(target)) return;
      setOpenMenu(null);
    };
    if (openMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenu]);

  // Close on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    if (openMenu) {
      document.addEventListener('keydown', handleEsc);
    }
    return () => document.removeEventListener('keydown', handleEsc);
  }, [openMenu]);

  const handleToggle = (id: MenuId) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  // When a menu is open, hovering another trigger switches to it
  const handleHover = (id: MenuId) => {
    if (openMenu && openMenu !== id) setOpenMenu(id);
  };

  return (
    <div
      ref={barRef}
      role="menubar"
      aria-label={t('menuBar.menuBar')}
      tabIndex={0}
      data-tour="title-bar"
      className={cn(
        'hidden w-full items-center lg:flex',
        'border-b border-border/30 surface-low',
        'z-40 shrink-0 select-none',
        isCompact ? 'h-7 gap-0 px-2' : 'h-8 gap-0 px-2',
      )}
      onContextMenu={handleContextMenu}
    >
      {/* Home button */}
      <HomeButton isCompact={isCompact} onClose={() => setOpenMenu(null)} />

      <div className="mx-1 h-3.5 w-px bg-border/30" />

      {/* Platform menus */}
      <MenuTrigger
        id="atlas"
        icon={
          <img
            src="/logos/munin.svg"
            aria-hidden
            alt=""
            className={isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5'}
          />
        }
        accentColor={MUNIN_PRIMARY}
        isOpen={openMenu === 'atlas'}
        isCompact={isCompact}
        onToggle={handleToggle}
        onHover={handleHover}
      />
      <MenuTrigger
        id="lab"
        icon={
          <img
            src="/logos/hugin.svg"
            aria-hidden
            alt=""
            className={isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5'}
          />
        }
        accentColor={HUGIN_PRIMARY}
        isOpen={openMenu === 'lab'}
        isCompact={isCompact}
        onToggle={handleToggle}
        onHover={handleHover}
      />

      <div className="mx-1 h-3.5 w-px bg-border/30" />

      {/* Utility menus */}
      <MenuTrigger
        id="view"
        isOpen={openMenu === 'view'}
        isCompact={isCompact}
        onToggle={handleToggle}
        onHover={handleHover}
      />
      <MenuTrigger
        id="help"
        isOpen={openMenu === 'help'}
        isCompact={isCompact}
        onToggle={handleToggle}
        onHover={handleHover}
      />

      {/* Navigation bar — back/forward + breadcrumbs (right side) */}
      <div className="mx-1 h-3.5 w-px bg-border/30" />
      <NavigationBar
        compact={isCompact}
        className="min-w-0 flex-1"
        rightSlot={<UtilityCluster />}
      />

      {/* Dropdown panels */}
      <AnimatePresence>
        {openMenu === 'atlas' && (
          <MenuDropdown
            anchorId="atlas"
            ariaLabel={t('atlas.title')}
            onClose={() => setOpenMenu(null)}
          >
            <PlatformMenuContent
              type="MUNIN_ATLAS"
              accentColor={MUNIN_PRIMARY}
              onClose={() => setOpenMenu(null)}
            />
          </MenuDropdown>
        )}
        {openMenu === 'lab' && (
          <MenuDropdown anchorId="lab" ariaLabel={t('lab.title')} onClose={() => setOpenMenu(null)}>
            <PlatformMenuContent
              type="HUGIN_LAB"
              accentColor={HUGIN_PRIMARY}
              onClose={() => setOpenMenu(null)}
            />
          </MenuDropdown>
        )}
        {openMenu === 'view' && (
          <MenuDropdown
            anchorId="view"
            ariaLabel={t('menuBar.view')}
            onClose={() => setOpenMenu(null)}
          >
            <ViewMenuContent onClose={() => setOpenMenu(null)} />
          </MenuDropdown>
        )}
        {openMenu === 'help' && (
          <MenuDropdown
            anchorId="help"
            ariaLabel={t('menuBar.help')}
            onClose={() => setOpenMenu(null)}
          >
            <HelpMenuContent onClose={() => setOpenMenu(null)} />
          </MenuDropdown>
        )}
      </AnimatePresence>

      {/* Context menu — hide self */}
      {menuPosition && (
        <BarContextMenu position={menuPosition} onClose={closeMenu} estimatedHeight={60}>
          <BarMenuItem
            label={t('menuBar.hide')}
            onClick={() => {
              useWorkspaceStore.getState().toggleMenuBar();
              closeMenu();
            }}
          />
        </BarContextMenu>
      )}
    </div>
  );
}
