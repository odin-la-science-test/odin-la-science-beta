import { describe, expect, it } from 'vitest';

import {
  buildLayoutTree,
  type LayoutNode,
  type PanelGroup,
  type PanelLeaf,
  type PanelSlot,
} from './layout-engine';

// AgDR-0111 coverage: buildLayoutTree is a pure, deterministic layout-tree
// builder — exercise every alignment mode + dock/overlay + side-placement
// branch and assert on the produced node tree.

function asGroup(node: LayoutNode): PanelGroup {
  if (node.type !== 'group') {
    throw new Error(`expected a group node, got ${node.type}`);
  }
  return node;
}

function flatten(node: LayoutNode): LayoutNode[] {
  return node.type === 'group' ? [node, ...node.children.flatMap(flatten)] : [node];
}

function leaves(node: LayoutNode): PanelLeaf[] {
  return flatten(node).filter((n): n is PanelLeaf => n.type === 'panel');
}

function slotOrder(node: PanelGroup): PanelSlot[] {
  return node.children.filter((c): c is PanelLeaf => c.type === 'panel').map((c) => c.slot);
}

function centerLeaf(node: LayoutNode): PanelLeaf | undefined {
  return leaves(node).find((l) => l.slot === 'center');
}

function allSlots(node: LayoutNode): PanelSlot[] {
  return leaves(node).map((l) => l.slot);
}

describe('buildLayoutTree', () => {
  it('no docked sidebars: center spans 100 and no sidebar leaves exist', () => {
    const tree = buildLayoutTree('center', 'overlay', 'overlay');
    const slots = allSlots(tree);

    expect(slots).not.toContain('primary-sidebar');
    expect(slots).not.toContain('secondary-sidebar');
    expect(slots).toContain('center');
    expect(slots).toContain('bottom');
    expect(centerLeaf(tree)?.defaultSize).toBe('100');
  });

  it("alignment 'center': a vertical [center, bottom] column sits inside the horizontal row", () => {
    const tree = asGroup(buildLayoutTree('center', 'overlay', 'overlay'));
    expect(tree.orientation).toBe('horizontal');

    const column = asGroup(tree.children[0]!);
    expect(column.orientation).toBe('vertical');
    expect(slotOrder(column)).toEqual(['center', 'bottom']);
  });

  it.each(['left', 'right', 'justify'] as const)(
    "alignment '%s': top-level vertical group with the bottom panel under a horizontal row",
    (align) => {
      const tree = asGroup(buildLayoutTree(align, 'overlay', 'overlay'));
      expect(tree.orientation).toBe('vertical');

      const row = asGroup(tree.children[0]!);
      expect(row.orientation).toBe('horizontal');

      const bottomNode = tree.children[1]!;
      expect(bottomNode.type).toBe('panel');
      expect((bottomNode as PanelLeaf).slot).toBe('bottom');
    },
  );

  it('docked primary on the left is placed before center; center shrinks to 60', () => {
    const tree = buildLayoutTree('justify', 'dock', 'overlay', true, false, 'left', 'right');
    const row = asGroup(asGroup(tree).children[0]!);

    expect(slotOrder(row)[0]).toBe('primary-sidebar');
    expect(slotOrder(row)).toContain('center');
    expect(centerLeaf(tree)?.defaultSize).toBe('60');
  });

  it('docked primary on the right is placed after center', () => {
    const tree = buildLayoutTree('justify', 'dock', 'overlay', true, false, 'right', 'left');
    const row = asGroup(asGroup(tree).children[0]!);
    const order = slotOrder(row);

    expect(order[order.length - 1]).toBe('primary-sidebar');
  });

  it('docked secondary on the right is placed after center', () => {
    const tree = buildLayoutTree('justify', 'overlay', 'dock', false, true, 'left', 'right');
    const row = asGroup(asGroup(tree).children[0]!);
    const order = slotOrder(row);

    expect(order[order.length - 1]).toBe('secondary-sidebar');
  });

  it('both sidebars docked on the same side: primary then secondary, both before center', () => {
    const tree = buildLayoutTree('justify', 'dock', 'dock', true, true, 'left', 'left');
    const row = asGroup(asGroup(tree).children[0]!);

    expect(slotOrder(row)).toEqual(['primary-sidebar', 'secondary-sidebar', 'center']);
  });

  it('dock mode but a closed sidebar is treated as not docked (excluded from the tree)', () => {
    const tree = buildLayoutTree('justify', 'dock', 'dock', false, false, 'left', 'right');
    const slots = allSlots(tree);

    expect(slots).not.toContain('primary-sidebar');
    expect(slots).not.toContain('secondary-sidebar');
    expect(centerLeaf(tree)?.defaultSize).toBe('100');
  });

  it('sidebar leaves carry their collapsible + size constraints', () => {
    const tree = buildLayoutTree('left', 'dock', 'dock', true, true, 'left', 'right');
    const primary = leaves(tree).find((l) => l.slot === 'primary-sidebar');
    const secondary = leaves(tree).find((l) => l.slot === 'secondary-sidebar');

    expect(primary).toMatchObject({
      collapsible: true,
      defaultSize: '15',
      minSize: '10',
      maxSize: '30',
    });
    expect(secondary).toMatchObject({
      collapsible: true,
      defaultSize: '25',
      minSize: '12',
      maxSize: '50',
    });
  });
});
