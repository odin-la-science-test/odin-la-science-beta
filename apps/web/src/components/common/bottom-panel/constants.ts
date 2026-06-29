import { Database, MousePointer, Navigation, ScrollText, Settings } from 'lucide-react';

import type { ActivityLogEntry, BottomPanelTab } from '@/stores/bottom-panel-store';

/** Built-in tabs that are always present */
export const BUILTIN_TABS: { id: BottomPanelTab; icon: typeof ScrollText; labelKey: string }[] = [
  // Display label "Output" (VS Code Panel vocabulary); the tab id stays `activity` (internal ≠ display).
  { id: 'activity', icon: ScrollText, labelKey: 'bottomPanel.output' },
];

export const ENTRY_TYPE_ICON: Record<ActivityLogEntry['type'], typeof Navigation> = {
  navigation: Navigation,
  action: MousePointer,
  data: Database,
  system: Settings,
};

export const ENTRY_TYPE_COLOR: Record<ActivityLogEntry['type'], string> = {
  navigation: 'text-blue-400',
  action: 'text-emerald-400',
  data: 'text-amber-400',
  system: 'text-muted-foreground',
};

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
