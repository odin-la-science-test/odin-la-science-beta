import { CalendarView } from './calendar-view';
import { CardsView } from './cards-view';
import { FeedView } from './feed-view';
import { GanttView } from './gantt-view';
import { KanbanView } from './kanban-view';
import { TableView } from './table-view';
import { TimelineView } from './timeline-view';
import type { ViewRenderer } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// VIEW REGISTRY (AgDR-LOCAL-0021 + AgDR-0207 trip-wire (a)) — an OPEN, string-
// keyed registry of view renderers. The 6 standard catalogue views (AgDR-0207)
// are pre-registered below; module-specific custom views (a phylogeny tree, a
// microplate plate grid, …) register a 7th+ renderer at feature load-time via
// `registerView`. The CollectionView dispatcher never changes — it resolves any
// id through this registry and falls back to the table renderer.
//
// The registry is keyed by `string` (not the closed `ViewType` union) so the
// catalogue is genuinely extensible per consumer. Each entry also owns its
// label (key + fallback) + icon — the single source of truth the toggle reads
// (the labels formerly hard-coded in collection-view-toggle.tsx live here now).
//
// Lives in its own module (not the barrel index.ts) so the dispatcher + toggle
// can import it without a barrel-internal cycle (dependency-cruiser no-circular,
// AgDR-0023).
// ═══════════════════════════════════════════════════════════════════════════

/** A registered view: its renderer + the label/icon the toggle displays. */
export interface ViewEntry {
  /** The component that renders the view. */
  renderer: ViewRenderer;
  /** i18n key for the toggle label. */
  labelKey: string;
  /** Fallback label when the i18n key is missing. */
  fallbackLabel: string;
  /** Optional Lucide icon name for the toggle option. */
  icon?: string;
}

const viewRegistry = new Map<string, ViewEntry>([
  [
    'table',
    { renderer: TableView, labelKey: 'common.viewTable', fallbackLabel: 'Table', icon: 'table' },
  ],
  [
    'cards',
    {
      renderer: CardsView,
      labelKey: 'common.viewCards',
      fallbackLabel: 'Cards',
      icon: 'layout-grid',
    },
  ],
  [
    'kanban',
    {
      renderer: KanbanView,
      labelKey: 'common.viewKanban',
      fallbackLabel: 'Kanban',
      icon: 'square-kanban',
    },
  ],
  [
    'gantt',
    {
      renderer: GanttView,
      labelKey: 'common.viewGantt',
      fallbackLabel: 'Gantt',
      icon: 'chart-no-axes-gantt',
    },
  ],
  [
    'timeline',
    {
      renderer: TimelineView,
      labelKey: 'common.viewTimeline',
      fallbackLabel: 'Timeline',
      icon: 'milestone',
    },
  ],
  [
    'calendar',
    {
      renderer: CalendarView,
      labelKey: 'common.viewCalendar',
      fallbackLabel: 'Calendar',
      icon: 'calendar',
    },
  ],
  // AgDR-0207 §10 / AgDR-0224 — the FEED view for SYSTEM aggregator streams
  // (notifications, activity/history). Reverse-chron single-column stream.
  [
    'feed',
    {
      renderer: FeedView,
      labelKey: 'common.viewFeed',
      fallbackLabel: 'Feed',
      icon: 'rss',
    },
  ],
]);

/**
 * Register a module-specific custom view (AgDR-0207 trip-wire (a)). Idempotent —
 * re-registering an id overwrites the entry, so calling at feature load-time is
 * safe across remounts.
 */
export function registerView(id: string, entry: ViewEntry): void {
  viewRegistry.set(id, entry);
}

/** The renderer for a view id, or the table view as the universal fallback. */
export function getViewRenderer(id: string): ViewRenderer {
  return viewRegistry.get(id)?.renderer ?? TableView;
}

/** The full entry (renderer + label + icon) for a view id, if registered. */
export function getViewEntry(id: string): ViewEntry | undefined {
  return viewRegistry.get(id);
}

/** The ids of every currently-registered view (standard + custom). */
export function registeredViews(): string[] {
  return [...viewRegistry.keys()];
}
