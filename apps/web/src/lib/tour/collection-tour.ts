import type { TourDefinition, TourStep } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION TOUR — the single shared walkthrough for every collection module
//
// Every "collection" module (AgDR-LOCAL-0021 `collection` capability) renders the
// same shared layout: a data table, a detail panel, a filter sidebar and a stats
// bar (each marked with `data-tour="…"` by the shared collection layout). The
// walkthrough is therefore identical across modules, so it lives here ONCE and is
// fired ONCE per user — completion is tracked under COLLECTION_TOUR_ID, not per
// module, so opening a second collection module does NOT replay it (#746).
// ═══════════════════════════════════════════════════════════════════════════

/** Completion id for the shared collection tour — one record covers ALL collections. */
export const COLLECTION_TOUR_ID = 'collection';

const COLLECTION_TOUR_STEPS: TourStep[] = [
  {
    element: '[data-tour="collection-table"]',
    titleKey: 'modules.tour.table.title',
    descriptionKey: 'modules.tour.table.description',
  },
  {
    element: '[data-tour="detail-panel"]',
    titleKey: 'modules.tour.detail.title',
    descriptionKey: 'modules.tour.detail.description',
    side: 'left',
  },
  {
    element: '[data-tour="filter-panel"]',
    titleKey: 'modules.tour.filters.title',
    descriptionKey: 'modules.tour.filters.description',
    side: 'left',
  },
  {
    element: '[data-tour="stats-bar"]',
    titleKey: 'modules.tour.stats.title',
    descriptionKey: 'modules.tour.stats.description',
    side: 'bottom',
  },
];

export const collectionTour: TourDefinition = {
  id: COLLECTION_TOUR_ID,
  nameKey: 'modules.tour.name',
  steps: COLLECTION_TOUR_STEPS,
};
