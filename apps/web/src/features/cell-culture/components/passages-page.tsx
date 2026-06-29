import { createDrilldownPage } from '@/lib/create-drilldown-page';

import { getPassageCardConfig, getPassageColumns } from '../config';
import { useCultureDetail, usePassages } from '../hooks';
import type { CellCulture, Passage } from '../types';
import { PassageDetailPanel } from './passage-detail';
import { PassageEditor } from './passage-editor';

// ═══════════════════════════════════════════════════════════════════════════
// PASSAGES PAGE - Drill-down page listing passages of a specific culture
// ═══════════════════════════════════════════════════════════════════════════

export const PassagesPage = createDrilldownPage<CellCulture, Passage>({
  moduleKey: 'cell-culture-passages',
  icon: 'flask-conical',
  parentRoute: '/lab/cell-culture',

  useParentDetail: useCultureDetail,
  getParentName: (culture) => culture.name,

  useData: usePassages,
  columns: getPassageColumns,
  cardConfig: getPassageCardConfig,
  defaultSort: { key: 'date', direction: 'desc' },
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards', 'calendar'], calendar: { dateField: 'date' } },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (parent culture name +
  // passage number — mirrors the detail panel title `P{passageNumber}`; a Passage
  // has no name/code of its own) and a deep-link route. A passage has no per-item
  // detail route; its deep link is the parent culture's passages collection page,
  // keyed by `cultureId` (the route :id), so a restored favourite lands on the
  // right culture's passages list.
  entityActions: {
    favorite: {
      getLabel: (item) => `${item.cultureName} — P${item.passageNumber}`,
      getRoute: (item) => `/lab/cell-culture/${item.cultureId}/passages`,
    },
  },

  renderDetail: ({ item, onClose }) => <PassageDetailPanel passage={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <PassageEditor
      onSaved={onSaved}
      onCancel={onCancel}
      moduleKey={moduleKey}
      parentId={parentId}
    />
  ),
  newItemConfig: {
    labelKey: 'cellCulture.passage.newPassage',
    createTitle: 'cellCulture.passage.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('cellCulture.passages')}` : t('cellCulture.passages'),
    searchPlaceholder: t('cellCulture.passage.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('cellCulture.passage.emptyTitle'),
    emptyDatabase: t('cellCulture.passage.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
