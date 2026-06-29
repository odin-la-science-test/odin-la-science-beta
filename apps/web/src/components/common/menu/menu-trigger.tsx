import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/utils';

import type { MenuId, MenuTriggerProps } from './types';

const MENU_LABELS: Record<MenuId, string> = {
  atlas: 'atlas.title',
  lab: 'lab.title',
  module: 'menuBar.module',
  'module-split': 'menuBar.module',
  view: 'menuBar.view',
  help: 'menuBar.help',
};

export function MenuTrigger({
  id,
  icon,
  label: labelOverride,
  accentColor,
  isOpen,
  isCompact,
  onToggle,
  onHover,
}: Readonly<MenuTriggerProps>) {
  const { t } = useTranslation();
  const displayLabel = labelOverride ?? t(MENU_LABELS[id]);

  return (
    <button
      type="button"
      data-menu-trigger={id}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      onClick={() => onToggle(id)}
      onMouseEnter={() => onHover(id)}
      className={cn(
        'relative flex items-center gap-1.5 rounded-sm transition-colors',
        isCompact ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        isOpen
          ? 'bg-muted/60 text-foreground'
          : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
      )}
      style={isOpen && accentColor ? { color: accentColor } : undefined}
    >
      {icon}
      <span className="font-medium">{displayLabel}</span>
    </button>
  );
}
