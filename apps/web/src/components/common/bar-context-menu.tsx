import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// BAR CONTEXT MENU - Shared primitives for right-click context menus
// Used by Activity Bar, Tab Bar, Status Bar, Bottom Panel, Menu Bar
// Follows the same visual language as TabContextMenu but DRY.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Primitives ─────────────────────────────────────────────────────────

export interface MenuItemProps {
  icon?: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  checked?: boolean;
}

export function MenuItem({
  icon,
  label,
  onClick,
  disabled,
  danger,
  checked,
}: Readonly<MenuItemProps>) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onClick();
      }}
      disabled={disabled}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-xs transition-colors',
        disabled && 'cursor-not-allowed text-muted-foreground/50',
        !disabled && danger && 'text-destructive hover:bg-destructive/10',
        !disabled && !danger && 'text-foreground hover:bg-muted/60',
      )}
    >
      {icon && <span className="flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>}
      <span className="flex-1 truncate">{label}</span>
      {checked !== undefined && (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          {checked && <Check className="h-3 w-3 text-primary" />}
        </span>
      )}
    </button>
  );
}

export function MenuSeparator() {
  return <hr className="my-1 h-px border-0 bg-border/40" />;
}

export interface SubMenuProps {
  icon?: ReactNode;
  label: string;
  children: ReactNode;
}

export function SubMenu({ icon, label, children }: Readonly<SubMenuProps>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [openLeft, setOpenLeft] = useState(false);

  const openSubmenu = useCallback(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      // If opening right would overflow, open left instead
      setOpenLeft(rect.right + 190 > window.innerWidth);
    }
    setOpen(true);
  }, []);

  // Keyboard: Enter/Space/ArrowRight open the submenu (and move focus into it);
  // ArrowLeft/Escape close it and return focus to the trigger.
  const handleTriggerKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        openSubmenu();
        // Focus first item once the submenu has rendered
        requestAnimationFrame(() => {
          submenuRef.current
            ?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')
            ?.focus();
        });
      } else if ((e.key === 'ArrowLeft' || e.key === 'Escape') && open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    },
    [open, openSubmenu],
  );

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- hover-zone wrapper only; the interactive control is the inner role="menuitem" <button> below, which is fully keyboard-operable (onFocus opens, onKeyDown handles Enter/Space/Arrow)
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={openSubmenu}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        onFocus={openSubmenu}
        onKeyDown={handleTriggerKeyDown}
        className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
      >
        {icon && <span className="flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>}
        <span className="flex-1 truncate">{label}</span>
        <ArrowRight className="h-3 w-3 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={submenuRef}
            role="menu"
            aria-label={label}
            initial={{ opacity: 0, x: openLeft ? 4 : -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: openLeft ? 4 : -4 }}
            transition={{ duration: 0.1 }}
            className={cn(
              'absolute top-0 min-w-[180px] rounded-lg px-1 py-1',
              'z-[101] border border-border/50 glass-popover shadow-xl',
              openLeft ? 'right-full mr-1' : 'left-full ml-1',
            )}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Generic Bar Context Menu container ─────────────────────────────────

export interface BarContextMenuProps {
  position: { x: number; y: number };
  onClose: () => void;
  children: ReactNode;
  /** Estimated height for viewport adjustment (default 300) */
  estimatedHeight?: number;
}

export function BarContextMenu({
  position,
  onClose,
  children,
  estimatedHeight = 300,
}: Readonly<BarContextMenuProps>) {
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  // Only restore focus when closed via keyboard (Escape), not on outside mouse click
  const shouldRestoreFocusRef = useRef(false);

  // Capture previous focus; restore on close only when appropriate
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (shouldRestoreFocusRef.current) {
        previousFocusRef.current?.focus();
      }
    };
  }, []);

  // Close on outside click or Escape; arrow key / Home / End / Tab navigation
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (menuRef.current && !menuRef.current.contains(target)) {
        shouldRestoreFocusRef.current = false;
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        shouldRestoreFocusRef.current = true;
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        shouldRestoreFocusRef.current = false;
        onClose();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const items = menuRef.current?.querySelectorAll<HTMLElement>(
          '[role="menuitem"]:not([disabled])',
        );
        if (!items || items.length === 0) return;
        const focused = document.activeElement;
        const idx = Array.from(items).findIndex((el) => el === focused);
        if (e.key === 'Home') {
          items[0]?.focus();
        } else if (e.key === 'End') {
          items[items.length - 1]?.focus();
        } else if (e.key === 'ArrowDown') {
          items[(idx + 1) % items.length]?.focus();
        } else {
          items[(idx - 1 + items.length) % items.length]?.focus();
        }
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  // Adjust position to keep menu in viewport
  const adjustedPosition = useMemo(() => {
    const menuWidth = 220;
    return {
      x: Math.min(position.x, window.innerWidth - menuWidth - 8),
      y: Math.min(position.y, window.innerHeight - estimatedHeight - 8),
    };
  }, [position, estimatedHeight]);

  return createPortal(
    <motion.div
      ref={menuRef}
      role="menu"
      aria-label={t('common.contextMenu')}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.1 }}
      onAnimationComplete={() => {
        const firstItem = menuRef.current?.querySelector<HTMLElement>(
          '[role="menuitem"]:not([disabled])',
        );
        firstItem?.focus();
      }}
      className={cn(
        'fixed z-[100] min-w-[200px] rounded-lg px-1 py-1.5',
        'border border-border/50 glass-popover shadow-xl',
      )}
      style={{ left: adjustedPosition.x, top: adjustedPosition.y }}
    >
      {children}
    </motion.div>,
    document.body,
  );
}

// ─── Hook: shared context menu position state ───────────────────────────

export function useBarContextMenuState() {
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);

  const handleContextMenu = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    e.preventDefault();
    setMenuPosition({ x: e.clientX, y: e.clientY });
  }, []);

  const closeMenu = useCallback(() => {
    setMenuPosition(null);
  }, []);

  return { menuPosition, handleContextMenu, closeMenu };
}
