import { useTranslation } from 'react-i18next';

import type { PhyloDrawingMode, PhyloNode } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// TREE VIEWER — SVG renderer for phylogenetic trees
//
// CLADOGRAM    : equal branch lengths (depth-based x)
// CONVENTIONAL : branch lengths proportional to stored branchLength values
// PHENOGRAM    : same as CONVENTIONAL (branch lengths = phenetic distance)
//
// Layout: root left, leaves right, rectangular (elbow) connectors
// ═══════════════════════════════════════════════════════════════════════════

const LEAF_SPACING = 30;
const TREE_WIDTH = 480;
const MARGIN = { top: 24, right: 220, bottom: 24, left: 48 };
const NODE_R = 4;
const LABEL_GAP = 8;

interface LayoutNode {
  id: number;
  label: string | null;
  parentId: number | null;
  branchLength: number | null;
  x: number;
  y: number;
  isLeaf: boolean;
}

interface BranchSegment {
  parentX: number;
  parentY: number;
  nodeX: number;
  nodeY: number;
  branchLength: number | null;
}

export function buildLayout(
  nodes: PhyloNode[],
  mode: PhyloDrawingMode,
): { layout: LayoutNode[]; branches: BranchSegment[] } {
  if (nodes.length === 0) return { layout: [], branches: [] };

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  // Only count an edge when the parent actually exists in this set — a node whose
  // parentNodeId dangles (deleted / foreign parent) becomes its own root below
  // rather than being silently dropped (#637).
  const childrenOf = new Map<number, number[]>();
  for (const n of nodes) {
    if (n.parentNodeId != null && nodeById.has(n.parentNodeId)) {
      const list = childrenOf.get(n.parentNodeId) ?? [];
      list.push(n.id);
      childrenOf.set(n.parentNodeId, list);
    }
  }

  // ALL roots (explicit null-parent nodes + orphans with an unresolved parent),
  // not just the first — every subtree is laid out so no node vanishes (#637).
  const roots = nodes.filter((n) => n.parentNodeId == null || !nodeById.has(n.parentNodeId));
  if (roots.length === 0) return { layout: [], branches: [] };

  const hasChildren = new Set(childrenOf.keys());

  // Compute depth and cumulative branch length for each node
  const depths = new Map<number, number>();
  const cumLen = new Map<number, number>();

  // The visited guard makes the DFS cycle-safe — a malformed hierarchy can no
  // longer infinite-recurse and crash the view (#637; the backend rejects cycles).
  const measured = new Set<number>();
  function measureDFS(id: number, depth: number, parentLen: number) {
    if (measured.has(id)) return;
    measured.add(id);
    const n = nodeById.get(id)!;
    const len = n.branchLength ?? 1;
    depths.set(id, depth);
    cumLen.set(id, parentLen + len);
    for (const childId of childrenOf.get(id) ?? []) {
      measureDFS(childId, depth + 1, parentLen + len);
    }
  }
  for (const r of roots) measureDFS(r.id, 0, 0);

  const maxDepth = Math.max(...depths.values(), 1);
  const maxCumLen = Math.max(...cumLen.values(), 1);

  // Assign y to leaves in DFS order
  let leafIdx = 0;
  const nodeY = new Map<number, number>();

  const placed = new Set<number>();
  function assignY(id: number): number {
    if (placed.has(id)) return nodeY.get(id) ?? 0; // cycle-safe
    placed.add(id);
    const children = childrenOf.get(id) ?? [];
    if (children.length === 0) {
      const y = leafIdx++ * LEAF_SPACING;
      nodeY.set(id, y);
      return y;
    }
    const childYs = children.map((cid) => assignY(cid));
    const y = (Math.min(...childYs) + Math.max(...childYs)) / 2;
    nodeY.set(id, y);
    return y;
  }
  for (const r of roots) assignY(r.id);

  function xFor(id: number): number {
    if (mode === 'CLADOGRAM') {
      return ((depths.get(id) ?? 0) / maxDepth) * TREE_WIDTH;
    }
    return ((cumLen.get(id) ?? 0) / maxCumLen) * TREE_WIDTH;
  }

  // Only emit nodes the DFS actually reached (every root's subtree). An
  // unreachable node in a pathological cycle is skipped, not dumped at (0,0).
  const layout: LayoutNode[] = nodes
    .filter((n) => depths.has(n.id))
    .map((n) => ({
      id: n.id,
      label: n.label ?? null,
      parentId: n.parentNodeId ?? null,
      branchLength: n.branchLength ?? null,
      x: xFor(n.id),
      y: nodeY.get(n.id) ?? 0,
      isLeaf: !hasChildren.has(n.id),
    }));

  const layoutMap = new Map(layout.map((n) => [n.id, n]));
  // Draw a branch only when the parent is itself laid out — an orphan root with a
  // dangling parent renders without a broken connector to a non-existent node.
  const branches: BranchSegment[] = layout
    .filter((n) => n.parentId !== null && layoutMap.has(n.parentId))
    .map((n) => {
      const parent = layoutMap.get(n.parentId!)!;
      return {
        parentX: parent.x,
        parentY: parent.y,
        nodeX: n.x,
        nodeY: n.y,
        branchLength: n.branchLength,
      };
    });

  return { layout, branches };
}

// ─── Component ───

interface TreeViewerProps {
  nodes: PhyloNode[];
  drawingMode: PhyloDrawingMode;
  isLoading: boolean;
}

export function TreeViewer({ nodes, drawingMode, isLoading }: Readonly<TreeViewerProps>) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        {t('common.loading')}
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="flex h-48 flex-col items-center justify-center gap-2">
        <p className="text-sm font-medium text-muted-foreground">
          {t('phylogeny.node.emptyTitle')}
        </p>
        <p className="text-xs text-muted-foreground">{t('phylogeny.node.emptyDesc')}</p>
      </div>
    );
  }

  const { layout, branches } = buildLayout(nodes, drawingMode);

  if (layout.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        {t('phylogeny.view.noRoot')}
      </div>
    );
  }

  const leafCount = layout.filter((n) => n.isLeaf).length;
  const svgH = Math.max(leafCount * LEAF_SPACING + MARGIN.top + MARGIN.bottom, 120);
  const svgW = TREE_WIDTH + MARGIN.left + MARGIN.right;
  const showBranchLabels = drawingMode !== 'CLADOGRAM';

  const toSvgX = (x: number) => x + MARGIN.left;
  const toSvgY = (y: number) => y + MARGIN.top;

  return (
    <div className="overflow-auto p-4">
      <div className="mb-3 text-xs text-muted-foreground">
        <span className="font-medium">{t(`phylogeny.drawingMode.${drawingMode}`)}</span>
        {' · '}
        {nodes.length} {t('phylogeny.nodes')}
      </div>
      <svg width={svgW} height={svgH} className="overflow-visible">
        <title>{t('phylogeny.view.ariaLabel')}</title>
        {/* Rectangular branch connectors */}
        {branches.map((b) => {
          const px = toSvgX(b.parentX);
          const py = toSvgY(b.parentY);
          const nx = toSvgX(b.nodeX);
          const ny = toSvgY(b.nodeY);
          const midX = (px + nx) / 2;
          return (
            <g key={`${b.parentX}-${b.parentY}-${b.nodeX}-${b.nodeY}`}>
              {/* Vertical segment at parent x */}
              <line
                x1={px}
                y1={py}
                x2={px}
                y2={ny}
                stroke="currentColor"
                strokeWidth={1.5}
                className="text-border"
              />
              {/* Horizontal segment to child */}
              <line
                x1={px}
                y1={ny}
                x2={nx}
                y2={ny}
                stroke="currentColor"
                strokeWidth={1.5}
                className="text-border"
              />
              {/* Branch length label (CONVENTIONAL / PHENOGRAM) */}
              {showBranchLabels && b.branchLength != null && (
                <text
                  x={midX}
                  y={ny - 4}
                  textAnchor="middle"
                  fontSize={9}
                  className="fill-muted-foreground"
                  style={{ fontFamily: 'inherit' }}
                >
                  {b.branchLength.toFixed(3)}
                </text>
              )}
            </g>
          );
        })}

        {/* Nodes + labels */}
        {layout.map((node) => {
          const cx = toSvgX(node.x);
          const cy = toSvgY(node.y);
          return (
            <g key={node.id}>
              <circle
                cx={cx}
                cy={cy}
                r={NODE_R}
                className={
                  node.isLeaf
                    ? 'fill-[var(--module-accent)]'
                    : 'fill-card stroke-[var(--module-accent)] stroke-[1.5]'
                }
              />
              {node.label ? (
                <text
                  x={node.isLeaf ? cx + NODE_R + LABEL_GAP : cx}
                  y={cy}
                  textAnchor={node.isLeaf ? 'start' : 'middle'}
                  dominantBaseline="middle"
                  dy={node.isLeaf ? 0 : -(NODE_R + 5)}
                  fontSize={11}
                  className="fill-foreground"
                  style={{ fontFamily: 'inherit' }}
                >
                  {node.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
