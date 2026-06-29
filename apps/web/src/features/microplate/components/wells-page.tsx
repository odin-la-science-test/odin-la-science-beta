import { createDrilldownPage } from '@/lib/create-drilldown-page';

import { getWellCardConfig, getWellColumns } from '../config';
import { usePlateDetail, useWells } from '../hooks';
import type { MicroPlate, Well } from '../types';
// Importing plate-view registers the `microplate-plate` custom view at load-time
// (AgDR-0207 trip-wire (a)) before the collection toggle renders its option.
import { MICROPLATE_PLATE_VIEW_ID } from './plate-view';
import { WellDetailPanel } from './well-detail';
import { WellEditor } from './well-editor';

// ===============================================================
// WELLS PAGE - Drill-down page listing wells of a specific plate
// Standard list views (table/cards) + a domain-specific custom plate-grid view
// (PlateViewer), registered + toggled via the open view registry.
// ===============================================================

const WellsListPage = createDrilldownPage<MicroPlate, Well>({
  moduleKey: 'microplate-wells',
  icon: 'circle-dot',
  parentRoute: '/lab/microplate',

  useParentDetail: usePlateDetail,
  getParentName: (plate) => plate.name,

  useData: useWells,
  columns: getWellColumns,
  cardConfig: getWellCardConfig,
  defaultSort: { key: 'row', direction: 'asc' },
  // AgDR-LOCAL-0021 + AgDR-0207 trip-wire (a): table/cards + the custom plate grid.
  collection: { views: ['table', 'cards'], customViews: [MICROPLATE_PLATE_VIEW_ID] },

  // AgDR-LOCAL-0021 §5 — favorite-label contract. A Well HAS a human label
  // (`${row}${column}`, e.g. "A1" — the canonical coordinate the detail panel +
  // table + card all render), but it has NO per-id detail route: the only routes
  // (definition.ts) are `lab/microplate` and `lab/microplate/:id`, where `:id` is
  // the PLATE id. A well is a sub-row of a plate; its "detail" is the inline
  // WellDetailPanel rendered inside this drill-down page, not a navigable URL —
  // there is no `lab/microplate/:plateId/wells/:wellId`. A stored favourite needs
  // a resolvable deep-link route, which wells cannot supply, so favorite is OFF
  // per the §5 "sub-row with no own route" exclusion. annotations + signets keep
  // defaulting to moduleKey ('microplate-wells').
  entityActions: {
    favorite: false,
  },

  renderDetail: ({ item, onClose }) => <WellDetailPanel well={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <WellEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} parentId={parentId} />
  ),
  newItemConfig: {
    labelKey: 'microplate.well.newWell',
    createTitle: 'microplate.well.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName
      ? `${parentName} — ${t('microplate.wellsLabel')}`
      : t('microplate.wellsLabel'),
    searchPlaceholder: t('microplate.well.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('microplate.well.emptyTitle'),
    emptyDatabase: t('microplate.well.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});

export function WellsPage() {
  return <WellsListPage />;
}
