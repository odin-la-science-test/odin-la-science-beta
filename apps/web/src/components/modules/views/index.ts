// ═══════════════════════════════════════════════════════════════════════════
// VIEW REGISTRY barrel (AgDR-LOCAL-0021). Pure re-export surface for external
// consumers; internal modules import siblings directly to avoid barrel cycles
// (dependency-cruiser no-circular, AgDR-0023).
// ═══════════════════════════════════════════════════════════════════════════

export { CalendarView } from './calendar-view';
export { CardsView } from './cards-view';
export { CollectionView } from './collection-view';
export { CollectionViewToggle } from './collection-view-toggle';
export { GanttView } from './gantt-view';
export { KanbanView } from './kanban-view';
export type { ViewEntry } from './registry';
export { getViewEntry, getViewRenderer, registeredViews, registerView } from './registry';
export { TableView } from './table-view';
export { TimelineView } from './timeline-view';
export type { ViewFieldMap, ViewRenderer, ViewRendererProps } from './types';
export { fieldValue } from './types';
