import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

import { MenuList } from './menu-primitives';
import type { MenuDropdownProps } from './types';

function getAnchorPos(anchorId: string) {
  const trigger = document.querySelector(`[data-menu-trigger="${anchorId}"]`);
  if (!trigger) return { top: 0, left: 0 };
  const rect = trigger.getBoundingClientRect();
  return { top: rect.bottom, left: rect.left };
}

export function MenuDropdown({ anchorId, children, ariaLabel, onClose }: MenuDropdownProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pos = getAnchorPos(anchorId);

  // Portal to <body> so backdrop-filter is not blocked by a parent's
  // own backdrop-filter (which creates an isolated stacking context).
  return createPortal(
    <motion.div
      ref={ref}
      data-menu-dropdown
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      className={cn(
        'fixed z-[100] mt-0',
        'max-w-[320px] min-w-[220px]',
        'rounded-lg border border-border/50',
        // Tier-4 floating menu (no scrim) → glass-popover, not glass-overlay
        // (AgDR-0037): a no-scrim translucent surface is illegible over busy
        // content. Matches the cluster dropdowns (Manage/Account/Utilities).
        'glass-popover shadow-2xl',
        'py-1',
      )}
      style={{ top: pos.top, left: pos.left }}
    >
      <MenuList ariaLabel={ariaLabel} onClose={onClose} autoFocus>
        {children}
      </MenuList>
    </motion.div>,
    document.body,
  );
}
