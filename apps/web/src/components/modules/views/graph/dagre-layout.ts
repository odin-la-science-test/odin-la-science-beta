import type { Edge, Node } from '@xyflow/react';
import dagre from 'dagre';

// ═══════════════════════════════════════════════════════════════════════════
// DAGRE LAYOUT (AgDR-0232 / AgDR-LOCAL-0037 §Phase-2) — auto-positions graph
// nodes with dagre's directed-acyclic layered algorithm. Imported ONLY by the
// lazy graph-canvas chunk, so `dagre` never enters the main bundle (AgDR-0030
// size budget).
//
// The collection's `graph` view runs this when a node has no persisted
// CanvasLayout position (first visit) and on the explicit "Auto-layout" toggle.
// ═══════════════════════════════════════════════════════════════════════════

/** Default node footprint dagre reserves (matches GraphNode's CSS box). */
export const NODE_WIDTH = 180;
export const NODE_HEIGHT = 56;

/** Returns a new node array with dagre-computed `position` for every node. */
export function dagreLayout(nodes: Node[], edges: Edge[]): Node[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  // Left-to-right layered layout — reads like a provenance/dependency chain.
  g.setGraph({ rankdir: 'LR', nodesep: 32, ranksep: 80, marginx: 24, marginy: 24 });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  return nodes.map((node) => {
    const { x, y } = g.node(node.id);
    // dagre centres nodes; React Flow positions by the top-left corner.
    return { ...node, position: { x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2 } };
  });
}
