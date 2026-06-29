import { createDrilldownPage } from '@/lib/create-drilldown-page';

import { getCryoCardConfig, getCryoColumns } from '../config';
import { useCryoSamples, useCultureDetail } from '../hooks';
import type { CellCulture, CryoSample } from '../types';
import { CryoDetailPanel } from './cryo-detail';
import { CryoEditor } from './cryo-editor';

// ═══════════════════════════════════════════════════════════════════════════
// CRYO SAMPLES PAGE - Drill-down page listing cryo samples of a culture
// ═══════════════════════════════════════════════════════════════════════════

export const CryoSamplesPage = createDrilldownPage<CellCulture, CryoSample>({
  moduleKey: 'cell-culture-cryo',
  icon: 'snowflake',
  parentRoute: '/lab/cell-culture',

  useParentDetail: useCultureDetail,
  getParentName: (culture) => culture.name,

  useData: useCryoSamples,
  columns: getCryoColumns,
  cardConfig: getCryoCardConfig,
  defaultSort: { key: 'frozenAt', direction: 'desc' },
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards', 'calendar'], calendar: { dateField: 'frozenAt' } },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (parent culture name +
  // freeze date — CryoSample has no name/code of its own) and a deep-link route.
  // A cryo sample has no per-item detail route; its deep link is the parent
  // culture's cryo collection page, keyed by `cultureId` (the route :id), so a
  // restored favourite lands on the right culture's frozen-samples list.
  entityActions: {
    favorite: {
      getLabel: (item) =>
        `${item.cultureName} — ${new Date(item.frozenAt).toLocaleDateString(undefined, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })}`,
      getRoute: (item) => `/lab/cell-culture/${item.cultureId}/cryo`,
    },
  },

  renderDetail: ({ item, onClose }) => <CryoDetailPanel sample={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <CryoEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} parentId={parentId} />
  ),
  newItemConfig: {
    labelKey: 'cellCulture.cryo.newSample',
    createTitle: 'cellCulture.cryo.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName
      ? `${parentName} — ${t('cellCulture.cryoSamples')}`
      : t('cellCulture.cryoSamples'),
    searchPlaceholder: t('cellCulture.cryo.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('cellCulture.cryo.emptyTitle'),
    emptyDatabase: t('cellCulture.cryo.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
