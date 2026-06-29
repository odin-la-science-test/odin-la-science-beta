// Importing graph-view registers the `graph` custom view at load-time
// (AgDR-0232 / AgDR-LOCAL-0037 §6, mirroring the AgDR-0207 trip-wire (a) path)
// before the collection toggle renders its option.
import { GRAPH_VIEW_ID } from '@/components/modules/views/graph-view';
import { createDrilldownPage } from '@/lib/create-drilldown-page';
import { defineEditable } from '@/lib/module-registry/types';

import { getPhyloNodeCardConfig, getPhyloNodeColumns } from '../config';
import { usePhyloNodes, usePhyloTreeDetail, useUpdateNode } from '../hooks';
import type { PhyloNode, PhyloTree, UpdatePhyloNodeRequest } from '../types';
import { NodeDetailPanel } from './node-detail';
import { NodeEditor } from './node-editor';
// Importing tree-view registers the `phylogeny-tree` custom view at load-time
// (AgDR-0207 trip-wire (a)) before the collection toggle renders its option.
import { PHYLOGENY_TREE_VIEW_ID } from './tree-view';

// ═══════════════════════════════════════════════════════════════════════════
// NODES PAGE - Drill-down page listing nodes of a specific tree
// Standard list views (table/cards) + a domain-specific custom SVG tree view,
// registered + toggled via the open view registry.
// ═══════════════════════════════════════════════════════════════════════════

interface NodeEditorWrapperProps {
  readonly onSaved: (node: PhyloNode) => void;
  readonly onCancel: () => void;
  readonly moduleKey: string;
  readonly parentId: number;
}

function NodeEditorWrapper({
  onSaved,
  onCancel,
  moduleKey,
  parentId,
}: Readonly<NodeEditorWrapperProps>) {
  const { data: nodes, isLoading } = usePhyloNodes(parentId);
  return (
    <NodeEditor
      onSaved={onSaved}
      onCancel={onCancel}
      moduleKey={moduleKey}
      parentId={parentId}
      isRoot={!isLoading && (!nodes || nodes.length === 0)}
    />
  );
}

const NodesListPage = createDrilldownPage<PhyloTree, PhyloNode>({
  moduleKey: 'phylogeny-nodes',
  icon: 'git-branch-plus',
  parentRoute: '/lab/phylogeny',

  useParentDetail: usePhyloTreeDetail,
  getParentName: (tree) => tree.name,

  useData: usePhyloNodes,
  columns: getPhyloNodeColumns,
  cardConfig: getPhyloNodeCardConfig,
  defaultSort: { key: 'label', direction: 'asc' },
  // AgDR-LOCAL-0021 + AgDR-0207 trip-wire (a): table/cards + the custom tree view,
  // plus (AgDR-LOCAL-0037 §1,§6) the `graph` view over cross-module `strain→
  // phylogeny-node` placement edges — an ADDITIONAL view alongside the SVG tree.
  collection: {
    views: ['table', 'cards'],
    customViews: [PHYLOGENY_TREE_VIEW_ID, GRAPH_VIEW_ID],
    graph: { entityType: 'phylogeny-node', labelField: 'label' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdatePhyloNodeRequest>({ label: true }) },
  },

  // The unified in-view patch channel (backed by the optimistic useUpdateNode).
  // Inline adapter rather than buildFieldPatch: the node mutation's variable shape
  // is `{ nodeId, data }`, not the `{ id, data }` buildFieldPatch assumes.
  useFieldPatch: (parentId) => {
    const u = useUpdateNode(parentId);
    return (item, fields) =>
      u.mutate({
        nodeId: item.id,
        data: fields as unknown as Parameters<typeof u.mutate>[0]['data'],
      });
  },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (the node label, with a
  // last-resort `Node #<id>` fallback only when a node is genuinely unlabelled) and a
  // deep-link to the node's tree nodes-page (nodes have no standalone detail route —
  // they open in the side panel of `/lab/phylogeny/:treeId`).
  entityActions: {
    favorite: {
      getLabel: (item) => item.label ?? `Node #${item.id}`,
      getRoute: (item) => `/lab/phylogeny/${item.treeId}`,
    },
  },

  renderDetail: ({ item, onClose }) => <NodeDetailPanel node={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <NodeEditorWrapper
      onSaved={onSaved}
      onCancel={onCancel}
      moduleKey={moduleKey}
      parentId={parentId}
    />
  ),
  newItemConfig: {
    labelKey: 'phylogeny.node.newNode',
    createTitle: 'phylogeny.node.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('phylogeny.nodes')}` : t('phylogeny.nodes'),
    searchPlaceholder: t('phylogeny.node.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('phylogeny.node.emptyTitle'),
    emptyDatabase: t('phylogeny.node.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});

export function NodesPage() {
  return <NodesListPage />;
}
