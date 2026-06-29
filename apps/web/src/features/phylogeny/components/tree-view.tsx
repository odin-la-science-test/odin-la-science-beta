import { useParams } from 'react-router';

import type { ViewRenderer } from '@/components/modules/views';
import { registerView } from '@/components/modules/views';

import { usePhyloNodes, usePhyloTreeDetail } from '../hooks';
import { TreeViewer } from './tree-viewer';

// ═══════════════════════════════════════════════════════════════════════════
// TREE VIEW (AgDR-0207 trip-wire (a) + AgDR-LOCAL-0021) — the phylogeny's
// domain-specific custom collection view (an SVG phylogenetic tree), now a
// first-class registered view rather than a bespoke page-swap. It self-sources
// its inputs (treeId from the route, nodes + drawingMode from the tree detail)
// and ignores the headless `ViewRendererProps` it receives — the tree owns its
// own rendering.
//
// Registered as `phylogeny-tree` at feature load-time (this module is imported
// by nodes-page.tsx, the drill-down route element), so the entry exists before
// the toggle renders the option.
// ═══════════════════════════════════════════════════════════════════════════

export const PHYLOGENY_TREE_VIEW_ID = 'phylogeny-tree';

const TreeView: ViewRenderer = () => {
  const { id } = useParams();
  const treeId = Number(id);
  const { data: tree } = usePhyloTreeDetail(treeId);
  const { data: nodes = [], isLoading } = usePhyloNodes(treeId);
  return (
    <TreeViewer
      nodes={nodes}
      drawingMode={tree?.drawingMode ?? 'CLADOGRAM'}
      isLoading={isLoading}
    />
  );
};

registerView(PHYLOGENY_TREE_VIEW_ID, {
  renderer: TreeView,
  labelKey: 'phylogeny.view.visual',
  fallbackLabel: 'Visual',
  icon: 'git-branch-plus',
});
