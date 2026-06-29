import type { HTMLAttributes, ReactNode } from 'react';

import type { ModuleType } from '@/api';

export type MenuId = 'atlas' | 'lab' | 'module' | 'module-split' | 'view' | 'help';

export interface MenuItemProps {
  children: ReactNode;
  onClick?: () => void;
  isActive?: boolean;
  disabled?: boolean;
  className?: string;
  accentColor?: string | null;
}

export interface MenuSubMenuProps {
  icon?: ReactNode;
  label: string;
  children: ReactNode;
}

/**
 * `role="menu"` container with WAI-ARIA APG roving keyboard navigation.
 * Extra props (e.g. `data-*` attributes) are forwarded to the container div.
 */
export interface MenuListProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Accessible name for the menu (maps to `aria-label`). */
  ariaLabel?: string;
  /** Called on Escape — closes the owning menu / submenu. */
  onClose?: () => void;
  /** Called on ArrowLeft — closes a submenu and returns focus to its trigger. */
  onLeft?: () => void;
  /** Move focus to the first item on mount (top-level dropdowns; not submenus). */
  autoFocus?: boolean;
}

export interface MenuTriggerProps {
  id: MenuId;
  icon?: ReactNode;
  /** Override the default i18n label */
  label?: string;
  accentColor?: string | null;
  isOpen: boolean;
  isCompact: boolean;
  onToggle: (id: MenuId) => void;
  onHover: (id: MenuId) => void;
}

export interface MenuDropdownProps {
  anchorId: MenuId;
  children: ReactNode;
  /** Accessible name for the menu container (maps to `aria-label`). */
  ariaLabel?: string;
  /** Called on Escape from within the menu. */
  onClose?: () => void;
}

export interface PlatformMenuContentProps {
  type: ModuleType;
  accentColor: string;
  onClose: () => void;
}

export interface OnCloseProps {
  onClose: () => void;
}
