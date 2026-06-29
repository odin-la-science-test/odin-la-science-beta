import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { BacteriumDetail, BacteriumEditor, IdentificationTools } from './components';
import {
  computeBacteriaStats,
  getBacteriaCardConfig,
  getBacteriaColumns,
  getBacteriaExportColumns,
  getBacteriaFilters,
} from './config';
import {
  useBacteria,
  useBacteriaSearch,
  useBatchDeletebacteria,
  useUpdateBacterium,
} from './hooks';
import type { Bacterium, UpdateBacteriumRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BACTERIOLOGY PAGE - Main module page
// ═══════════════════════════════════════════════════════════════════════════

const BacteriologyPageBase = createCollectionPage<Bacterium>({
  moduleKey: 'bacteriology',
  iconName: 'bug',
  backTo: '/atlas',
  translations: (t) => ({
    title: t('bacteriology.title'),
    searchPlaceholder: t('common.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('modules.emptyTitle'),
    emptyDatabase: t('modules.emptyDatabase'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useBacteria,
  useSearch: useBacteriaSearch,
  filters: getBacteriaFilters,
  columns: getBacteriaColumns,
  computeStats: computeBacteriaStats,
  exportConfig: { getColumns: getBacteriaExportColumns },
  cardConfig: getBacteriaCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    // Conservative whitelist of safe scalar text fields PATCH-able via Update*Dto.
    editable: {
      fields: defineEditable<UpdateBacteriumRequest>({
        species: true,
        strain: true,
        pathogenicity: true,
        habitat: true,
        mlst: true,
      }),
    },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateBacterium —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateBacterium()),
  IdentificationToolsComponent: IdentificationTools,
  renderDetail: ({ item, onClose }) => <BacteriumDetail bacterium={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <BacteriumEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: {
    labelKey: 'bacteriology.newBacterium',
    createTitle: 'bacteriology.createTitle',
  },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeletebacteria),
  // AgDR-LOCAL-0021 §5 — favourite carries the bacterium's species (+ strain
  // when present), never a raw numeric id. Detail route base is /atlas/bacteriology
  // (definition.ts resultRoute).
  entityActions: {
    annotations: { entityType: 'bacterium' },
    favorite: {
      getLabel: (item) => [item.species, item.strain].filter(Boolean).join(' '),
      getRoute: (item) => `/atlas/bacteriology/${item.id}`,
    },
  },
});

/** Bacteriology page — bottom panel tabs auto-registered via ModuleLifecycleWrapper */
export const BacteriologyPage = BacteriologyPageBase;
