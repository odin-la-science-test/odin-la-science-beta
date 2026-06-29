import { makeBatchDeleteHandler } from '@/hooks/use-batch-delete-handler';
import { buildFieldPatch } from '@/hooks/use-field-patch';
import { createCollectionPage } from '@/lib/create-collection-page';
import { defineEditable } from '@/lib/module-registry/types';

import { TreeDetailPanel, TreeEditor } from './components';
import { getPhyloTreeCardConfig, getPhyloTreeColumns } from './config';
import {
  useBatchDeletePhyloTrees,
  useMyPhyloTrees,
  useSearchPhyloTrees,
  useUpdatePhyloTree,
} from './hooks';
import type { PhyloTree, UpdatePhyloTreeRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PHYLOGENY PAGE - Hugin Lab phylogenetic trees module
// Click on a tree opens detail panel with "View nodes" button
// which navigates to /lab/phylogeny/:id (drill-down to nodes)
// ═══════════════════════════════════════════════════════════════════════════

export const PhylogenyPage = createCollectionPage<PhyloTree>({
  moduleKey: 'phylogeny',
  iconName: 'git-branch-plus',
  backTo: '/lab',
  translations: (t) => ({
    title: t('phylogeny.title'),
    searchPlaceholder: t('phylogeny.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('phylogeny.emptyTitle'),
    emptyDatabase: t('phylogeny.emptyDesc'),
    searchNoResults: (query) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
  useData: useMyPhyloTrees,
  useSearch: useSearchPhyloTrees,
  defaultSort: { key: 'updatedAt', direction: 'desc' },
  columns: getPhyloTreeColumns,
  cardConfig: getPhyloTreeCardConfig,
  renderDetail: ({ item, onClose }) => <TreeDetailPanel tree={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey }) => (
    <TreeEditor onSaved={onSaved} onCancel={onCancel} moduleKey={moduleKey} />
  ),
  newItemConfig: { labelKey: 'phylogeny.newTree', createTitle: 'phylogeny.createTitle' },
  hasEdit: false,
  useBatchDelete: makeBatchDeleteHandler(useBatchDeletePhyloTrees),
  collection: {
    views: ['table', 'cards'],
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdatePhyloTreeRequest>({ name: true }) },
  }, // AgDR-LOCAL-0021
  // The unified in-view patch channel (backed by the optimistic useUpdatePhyloTree —
  // a single-field PATCH is optimistic + reversible via useOptimisticUpdate).
  useFieldPatch: () => buildFieldPatch(useUpdatePhyloTree()),
  // AgDR-LOCAL-0021 §5 favorite-label contract: a phylogenetic tree carries a
  // human name + a per-id detail route, so a stored favourite deep-links to the
  // tree by its label rather than a raw id. annotations + signets keep their
  // default `moduleKey` binding ('phylogeny'), so they are not overridden here.
  entityActions: {
    favorite: {
      getLabel: (item: PhyloTree) => item.name,
      getRoute: (item: PhyloTree) => `/lab/phylogeny/${item.id}`,
    },
  },
});
