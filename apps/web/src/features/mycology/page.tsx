import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { FungusDetail, FungusEditor, IdentificationTools } from './components';
import {
  computeFungiStats,
  getFungiCardConfig,
  getFungiColumns,
  getFungiExportColumns,
  getFungiFilters,
} from './config';
import { useBatchDeletefungi, useFungi, useFungiSearch, useUpdateFungus } from './hooks';
import type { Fungus, UpdateFungusRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MYCOLOGY PAGE - Main module page
// ═══════════════════════════════════════════════════════════════════════════

const MycologyPageBase = createCollectionPage<Fungus>({
  moduleKey: 'mycology',
  iconName: 'leaf',
  backTo: '/atlas',
  translations: (t) => ({
    title: t('mycology.title'),
    searchPlaceholder: t('common.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('modules.emptyTitle'),
    emptyDatabase: t('modules.emptyDatabase'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useFungi,
  useSearch: useFungiSearch,
  filters: getFungiFilters,
  columns: getFungiColumns,
  computeStats: computeFungiStats,
  exportConfig: { getColumns: getFungiExportColumns },
  cardConfig: getFungiCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateFungusRequest>({ species: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateFungus —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateFungus()),
  useBatchDelete: makeBatchDeleteHandler(useBatchDeletefungi),
  IdentificationToolsComponent: IdentificationTools,
  renderDetail: ({ item, onClose }) => <FungusDetail fungus={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <FungusEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'mycology.newFungus', createTitle: 'mycology.createTitle' },
  hasEdit: false,
  // AgDR-LOCAL-0021 §5: favourite carries the fungus' human species name (the
  // card/table title field, definition.ts search title), never a raw numeric
  // id. Detail route base is /atlas/mycology (definition.ts resultRoute).
  entityActions: {
    annotations: { entityType: 'fungus' },
    favorite: {
      getLabel: (item) => item.species,
      getRoute: (item) => `/atlas/mycology/${item.id}`,
    },
  },
});

/** Mycology page — bottom panel tabs auto-registered via ModuleLifecycleWrapper */
export const MycologyPage = MycologyPageBase;
