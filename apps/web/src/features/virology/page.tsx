import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { ViralStrainDetail, ViralStrainEditor } from './components';
import {
  computeViralStrainStats,
  getViralStrainCardConfig,
  getViralStrainColumns,
  getViralStrainExportColumns,
  getViralStrainFilters,
} from './config';
import {
  useBatchDeleteviralStrains,
  useUpdateViralStrain,
  useViralStrains,
  useViralStrainsSearch,
} from './hooks';
import type { UpdateViralStrainRequest, ViralStrain } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// VIROLOGY PAGE — Main module page (AgDR-LOCAL-0044)
//
// Mirrors the bacteriology/mycology Collection page, minus the identification
// tools (viruses are not API-coded — no biochemical identification). Now an
// org-contributed CRUD catalog (#629): create via the sidebar editor, in-cell
// patch + bulk delete via the generic collection capability. The active-
// collection !system gate that authorises mutations is enforced generically
// elsewhere. The field-by-field comparison comes for free via comparison-store.
// ═══════════════════════════════════════════════════════════════════════════

export const VirologyPage = createCollectionPage<ViralStrain>({
  moduleKey: 'virology',
  iconName: 'bug',
  backTo: '/atlas',
  translations: (t) => ({
    title: t('virology.title'),
    searchPlaceholder: t('common.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('modules.emptyTitle'),
    emptyDatabase: t('modules.emptyDatabase'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useViralStrains,
  useSearch: useViralStrainsSearch,
  filters: getViralStrainFilters,
  columns: getViralStrainColumns,
  computeStats: computeViralStrainStats,
  exportConfig: { getColumns: getViralStrainExportColumns },
  cardConfig: getViralStrainCardConfig,
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateViralStrainRequest>({ vector: true }) },
  },
  // The unified in-view patch channel (backed by the optimistic useUpdateViralStrain —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdateViralStrain()),
  renderDetail: ({ item, onClose }) => <ViralStrainDetail viralStrain={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <ViralStrainEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'virology.newViralStrain', createTitle: 'virology.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeleteviralStrains),
  // AgDR-LOCAL-0021 §5 — favourite carries the strain's scientific name (+ strain
  // name when present), never a raw numeric id. Detail route base is
  // /atlas/virology (definition.ts resultRoute). Overlay entityType resolves to
  // the registered entitySlug 'viral-strain' (LOCAL-0008 morph map / AgDR-0231).
  entityActions: {
    annotations: { entityType: 'viral-strain' },
    favorite: {
      getLabel: (item) => [item.scientificName, item.strainName].filter(Boolean).join(' '),
      getRoute: (item) => `/atlas/virology/${item.id}`,
    },
  },
});
