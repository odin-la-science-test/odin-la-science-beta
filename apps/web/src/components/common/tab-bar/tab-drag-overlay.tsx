import { ModuleIcon } from '@/components/ui/module-icon';
import type { Tab } from '@/stores';

export function TabDragOverlay({ tab }: Readonly<{ tab: Tab }>) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-foreground shadow-lg">
      <ModuleIcon
        icon={tab.icon}
        svgIcon={tab.svgIcon}
        className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
        noScale
      />
      <span className="max-w-[120px] truncate font-medium">{tab.title}</span>
    </div>
  );
}
