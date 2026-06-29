import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { cn } from '@/lib/utils';

import type { MenuItemProps, MenuListProps, MenuSubMenuProps } from './types';

// ─── Roving-focus helpers (WAI-ARIA APG menu pattern) ────────────────────
//
// The menu implements roving focus: only one item is in the tab order, arrow
// keys move DOM focus between items. We resolve the focusable menu items at
// keydown time by querying the container for `[role="menuitem"]` (skipping
// disabled ones), so the set stays correct as menu content changes.

const MENU_ITEM_SELECTOR = '[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)';

function getMenuItems(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR));
}

/** Focus the item at `index`, clamped into the available range. */
function focusItemAt(items: HTMLElement[], index: number) {
  if (items.length === 0) return;
  const clamped = ((index % items.length) + items.length) % items.length;
  items[clamped]?.focus();
}

// ─── Reusable menu item ──────────────────────────────────────────────────

export function MenuItem({
  children,
  onClick,
  isActive,
  disabled,
  className,
  accentColor,
}: Readonly<MenuItemProps>) {
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled ? true : undefined}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={cn(
        'flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs',
        'transition-colors duration-75',
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:bg-muted/40',
        isActive && 'bg-muted/30',
        className,
      )}
      style={isActive && accentColor ? { borderLeft: `2px solid ${accentColor}` } : undefined}
    >
      {children}
    </button>
  );
}

// ─── Menu container (role="menu" + roving keyboard navigation) ───────────
//
// Wraps the items of a dropdown panel. Implements the WAI-ARIA APG menu
// keyboard pattern:
//   - ArrowDown / ArrowUp : move roving focus between items (wraps)
//   - Home / End          : focus first / last item
//   - Escape              : close the menu (via onClose)
// ArrowRight / ArrowLeft (open/close submenus) are handled by MenuSubMenu,
// which lives inside this container. Mouse behaviour is untouched — these
// handlers only react to keyboard events.

export function MenuList({
  children,
  onClose,
  onLeft,
  ariaLabel,
  className,
  autoFocus = false,
  ...rest
}: Readonly<MenuListProps>) {
  const listRef = useRef<HTMLDivElement>(null);

  // On open, optionally move focus to the first item so arrow keys work
  // immediately. Opt-in: top-level dropdowns auto-focus (opened by click /
  // keyboard); submenus do NOT (they may open on hover — moving focus on hover
  // would yank the caret away from the mouse user). Submenus focus explicitly
  // when opened via the keyboard instead.
  useEffect(() => {
    if (autoFocus) focusItemAt(getMenuItems(listRef.current), 0);
  }, [autoFocus]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const items = getMenuItems(listRef.current);
      const currentIndex = items.indexOf(document.activeElement as HTMLElement);

      // Submenu panels are React children of their parent MenuList (the portal
      // keeps them in the React tree), so a key handled here must not also
      // bubble up and be re-handled by an ancestor menu. We stop propagation on
      // every key we act on; the ancestor only sees keys we ignore.
      let handled = true;
      switch (e.key) {
        case 'ArrowDown':
          focusItemAt(items, currentIndex < 0 ? 0 : currentIndex + 1);
          break;
        case 'ArrowUp':
          focusItemAt(items, currentIndex < 0 ? items.length - 1 : currentIndex - 1);
          break;
        case 'Home':
          focusItemAt(items, 0);
          break;
        case 'End':
          focusItemAt(items, items.length - 1);
          break;
        // ArrowLeft closes the current submenu and returns focus to its trigger.
        // Only acted on when a handler is provided (i.e. inside a submenu panel).
        case 'ArrowLeft':
          if (onLeft) onLeft();
          else handled = false;
          break;
        case 'Escape':
          onClose?.();
          break;
        default:
          handled = false;
          break;
      }
      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [onClose, onLeft],
  );

  return (
    <div
      ref={listRef}
      role="menu"
      tabIndex={-1}
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={className}
      {...rest}
    >
      {children}
    </div>
  );
}

// ─── Separator ───────────────────────────────────────────────────────────

export function MenuSeparator() {
  return <div className="mx-2 my-1 h-px bg-border/30" />;
}

// ─── SubMenu portal (rendered in <body> for correct backdrop-filter) ────
//
// Why a portal?  backdrop-filter on a nested element inside a parent that
// already has backdrop-filter creates an isolated stacking context in the
// browser — the blur renders against the parent instead of the page.
// Portalling to <body> gives the sub-menu its own stacking context so
// glass-popover looks identical to the parent MenuDropdown.
//
// Why a wrapper component?  AnimatePresence needs a React component as
// direct child to detect mount/unmount — a raw createPortal() call does
// not work.  SubMenuPortal wraps the portal so exit animations fire.

function SubMenuPortal({
  pos,
  children,
  onMouseEnter,
  onMouseLeave,
}: Readonly<{
  pos: { top: number; left: number };
  children: React.ReactNode;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}>) {
  return createPortal(
    <motion.div
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -4 }}
      transition={{ duration: 0.1 }}
      className="fixed z-[101] min-w-[200px] rounded-lg border border-border/50 glass-popover py-1 shadow-2xl"
      style={{ top: pos.top, left: pos.left }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {children}
    </motion.div>,
    document.body,
  );
}

// ─── SubMenu for TitleBar dropdowns ──────────────────────────────────────
//
// Generic nested submenu with hover-to-open. Renders content in a portal
// (SubMenuPortal) for correct glass-popover rendering.
//
// Usage:
//   <MenuSubMenu label="Category" icon={<Icon />}>
//     <MenuItem onClick={...}>Item 1</MenuItem>
//     <MenuItem onClick={...}>Item 2</MenuItem>
//     <MenuSubMenu label="Nested">     ← supports nesting
//       <MenuItem>...</MenuItem>
//     </MenuSubMenu>
//   </MenuSubMenu>
//
// The 100ms close timer bridges the mouse gap between the trigger row and
// the portal panel — entering either element cancels the pending close.

export function MenuSubMenu({ icon, label, children }: Readonly<MenuSubMenuProps>) {
  const [open, setOpen] = useState(false);
  // Whether the current open was triggered by the keyboard (→ auto-focus the
  // first submenu item) vs the mouse (→ leave focus where the user pointed).
  const [openedByKeyboard, setOpenedByKeyboard] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const keepOpen = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }, []);

  const scheduleClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 100);
  }, []);

  const computePos = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const openLeft = rect.right + 200 > window.innerWidth;
    setPos({
      top: rect.top,
      left: openLeft ? rect.left - 4 : rect.right + 4,
    });
  }, []);

  const handleMouseEnter = useCallback(() => {
    setOpenedByKeyboard(false);
    keepOpen();
    computePos();
  }, [keepOpen, computePos]);

  // Open the submenu via the keyboard — the inner MenuList auto-focuses its
  // first item (autoFocus={openedByKeyboard}).
  const openViaKeyboard = useCallback(() => {
    setOpenedByKeyboard(true);
    computePos();
    keepOpen();
  }, [computePos, keepOpen]);

  // Close the submenu and return focus to the trigger (keyboard path).
  const closeViaKeyboard = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      switch (e.key) {
        // ArrowRight / Enter / Space open the submenu and enter it.
        case 'ArrowRight':
        case 'Enter':
        case ' ':
          e.preventDefault();
          e.stopPropagation();
          openViaKeyboard();
          break;
        // ArrowLeft closes the submenu when it is open (otherwise let the
        // parent MenuList ignore it).
        case 'ArrowLeft':
          if (open) {
            e.preventDefault();
            e.stopPropagation();
            closeViaKeyboard();
          }
          break;
        default:
          break;
      }
    },
    [open, openViaKeyboard, closeViaKeyboard],
  );

  return (
    <div role="none" ref={triggerRef} onMouseEnter={handleMouseEnter} onMouseLeave={scheduleClose}>
      <button
        ref={buttonRef}
        type="button"
        role="menuitem"
        tabIndex={-1}
        aria-haspopup="menu"
        aria-expanded={open}
        onKeyDown={handleKeyDown}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors duration-75 hover:bg-muted/40"
      >
        {icon}
        <span className="flex-1 truncate">{label}</span>
        <ChevronRight aria-hidden="true" className="h-3 w-3 shrink-0 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <SubMenuPortal pos={pos} onMouseEnter={keepOpen} onMouseLeave={scheduleClose}>
            {/* ArrowLeft inside the submenu closes it and returns to the trigger. */}
            <MenuList
              ariaLabel={label}
              onClose={closeViaKeyboard}
              onLeft={closeViaKeyboard}
              autoFocus={openedByKeyboard}
            >
              {children}
            </MenuList>
          </SubMenuPortal>
        )}
      </AnimatePresence>
    </div>
  );
}
