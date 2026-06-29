import { describe, expect, it } from 'vitest';

import type { PhyloNode } from '../types';
import { buildLayout } from './tree-viewer';

// Minimal fixture — buildLayout only reads id / parentNodeId / label / branchLength.
const n = (id: number, parentNodeId: number | null, label: string | null = null): PhyloNode => {
  const node = { id, parentNodeId, label, branchLength: null };
  return node as PhyloNode;
};

describe('buildLayout (#637)', () => {
  it('lays out every root, not just the first (multi-root tree)', () => {
    const { layout } = buildLayout(
      [n(1, null, 'rootA'), n(2, 1, 'a-child'), n(3, null, 'rootB'), n(4, 3, 'b-child')],
      'CLADOGRAM',
    );
    // All four nodes are positioned — the second root's subtree no longer vanishes.
    expect(layout.map((l) => l.id).sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
  });

  it('renders an orphan (dangling parent) as its own root, without a broken branch', () => {
    const { layout, branches } = buildLayout(
      [n(1, null, 'root'), n(2, 999, 'orphan')], // parent 999 does not exist
      'CLADOGRAM',
    );
    expect(layout.map((l) => l.id).sort((a, b) => a - b)).toEqual([1, 2]);
    expect(branches).toHaveLength(0); // no connector drawn to the missing parent
  });

  it('is cycle-safe — an unreachable cycle does not infinite-recurse or crash', () => {
    // 1->2->3 reachable from the root; 4<->5 is a detached cycle.
    const nodes = [n(1, null, 'root'), n(2, 1), n(3, 2), n(4, 5), n(5, 4)];
    expect(() => buildLayout(nodes, 'CLADOGRAM')).not.toThrow();
    const { layout } = buildLayout(nodes, 'CLADOGRAM');
    expect(layout.map((l) => l.id)).toEqual(expect.arrayContaining([1, 2, 3]));
  });

  it('returns an empty layout when no root exists (pure cycle)', () => {
    const { layout } = buildLayout([n(1, 2), n(2, 1)], 'CLADOGRAM');
    expect(layout).toEqual([]);
  });
});
