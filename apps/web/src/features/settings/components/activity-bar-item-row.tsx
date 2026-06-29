import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { registry } from '@/lib/module-registry/registry';
import { cn } from '@/lib/utils';
import type { ActivityBarItemId } from '@/stores';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

// ─── Activity Bar Item Row ───

// Shell-only panels (no ModuleDefinition): translation key map kept for them
// alone. MODULE labels are resolved from the registry (translationKey), never
// hardcoded here — Core conventions / AgDR-LOCAL-0004.
const SHELL_PANEL_LABEL_KEYS: Record<string, string> = {
  explorer: 'activityBar.explorer',
  history: 'activityBar.history',
  settings: 'settings.title',
};

export interface ActivityBarItemRowProps {
  id: ActivityBarItemId;
  icon: string;
  visible: boolean;
  onToggle: () => void;
}

export function ActivityBarItemRow({
  id,
  icon,
  visible,
  onToggle,
}: Readonly<ActivityBarItemRowProps>) {
  const { t } = useTranslation();
  const panelLabel = usePanelRegistryStore((s) => s.panels[id]?.label);
  // Resolution order: runtime panel label → module registry translationKey →
  // shell-panel key → raw id. Modules never need an entry in the local map.
  const moduleKey = registry.getById(id)?.translationKey;
  const label = panelLabel ?? t(moduleKey ?? SHELL_PANEL_LABEL_KEYS[id] ?? id);

  return (
    <button
      onClick={onToggle}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-all',
        visible
          ? 'border-border/40 bg-card hover:border-border/60'
          : 'border-border/20 bg-card opacity-60 hover:opacity-80',
      )}
    >
      <span className={cn('shrink-0', visible ? 'text-foreground' : 'text-muted-foreground')}>
        <DynamicIcon name={icon} className="h-4 w-4" />
      </span>
      <span className="flex-1 truncate text-sm font-medium">{label}</span>
      <span className={cn('shrink-0', visible ? 'text-foreground/60' : 'text-muted-foreground')}>
        {visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
      </span>
    </button>
  );
}
