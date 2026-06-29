import { useTranslation } from 'react-i18next';

import { DynamicIcon } from '@/components/ui/dynamic-icon';
import type { DynamicBottomTab } from '@/stores/bottom-panel-store';

interface DynamicTabDragOverlayProps {
  tab: DynamicBottomTab;
}

export function DynamicTabDragOverlay({ tab }: Readonly<DynamicTabDragOverlayProps>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-1.5 rounded-md border border-border bg-popover px-3 py-1.5 text-xs font-medium shadow-lg">
      <DynamicIcon name={tab.icon} className="h-3.5 w-3.5 text-muted-foreground" />
      {t(tab.labelKey)}
    </div>
  );
}
