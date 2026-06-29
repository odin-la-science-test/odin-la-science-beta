import { BadRequestException } from '@nestjs/common';

import { PhylogenyService } from './phylogeny.service';

// #637 — parent-edge integrity: createNode / updateNode must reject a parent from
// another tree, a node parented to itself, and a reparent that would close a cycle.
// assertValidParent is private, so it is exercised through the public methods.

const orgId = 1n;
const treeId = 1n;
// recordActivity (BaseCollectionService) just needs a non-throwing audit sink.
const audit = new Proxy({}, { get: () => jest.fn() }) as never;

const build = (prisma: unknown): PhylogenyService => new PhylogenyService(prisma as never, audit);

describe('PhylogenyService — parent-edge validation (#637)', () => {
  describe('createNode', () => {
    it('rejects a parent that belongs to another tree', async () => {
      const prisma = {
        phyloTree: { findFirst: jest.fn().mockResolvedValue({ id: treeId }) },
        phyloNode: { findFirst: jest.fn().mockResolvedValue(null), create: jest.fn() },
      };
      await expect(
        build(prisma).createNode(treeId, { parentNodeId: 99 }, orgId, 1n),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.phyloNode.create).not.toHaveBeenCalled();
    });

    it('accepts a null parent (root) without a parent lookup', async () => {
      const prisma = {
        phyloTree: { findFirst: jest.fn().mockResolvedValue({ id: treeId }) },
        phyloNode: {
          findFirst: jest.fn(),
          create: jest.fn().mockResolvedValue({ id: 10n, _count: { children: 0 } }),
        },
      };
      await build(prisma).createNode(treeId, {}, orgId, 1n);
      expect(prisma.phyloNode.findFirst).not.toHaveBeenCalled();
      expect(prisma.phyloNode.create).toHaveBeenCalled();
    });

    it('accepts a valid same-tree parent', async () => {
      const prisma = {
        phyloTree: { findFirst: jest.fn().mockResolvedValue({ id: treeId }) },
        phyloNode: {
          findFirst: jest.fn().mockResolvedValue({ id: 5n }),
          create: jest.fn().mockResolvedValue({ id: 10n, _count: { children: 0 } }),
        },
      };
      await build(prisma).createNode(treeId, { parentNodeId: 5 }, orgId, 1n);
      expect(prisma.phyloNode.create).toHaveBeenCalled();
    });
  });

  describe('updateNode', () => {
    it('rejects making a node its own parent', async () => {
      const prisma = {
        phyloTree: { findFirst: jest.fn().mockResolvedValue({ id: treeId }) },
        phyloNode: {
          findFirst: jest.fn().mockResolvedValue({ id: 10n, treeId, _count: { children: 0 } }),
          findMany: jest.fn(),
          update: jest.fn(),
        },
      };
      await expect(
        build(prisma).updateNode(treeId, 10n, { parentNodeId: 10 }, orgId, 1n),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.phyloNode.update).not.toHaveBeenCalled();
    });

    it('rejects a reparent that would create a cycle (10 -> 20 -> 30, reparent 10 under 30)', async () => {
      const prisma = {
        phyloTree: { findFirst: jest.fn().mockResolvedValue({ id: treeId }) },
        phyloNode: {
          findFirst: jest
            .fn()
            .mockResolvedValueOnce({ id: 10n, treeId, _count: { children: 1 } }) // findNodeById(10)
            .mockResolvedValueOnce({ id: 30n }), // assertValidParent: parent 30 exists
          findMany: jest.fn().mockResolvedValue([
            { id: 10n, parentNodeId: null },
            { id: 20n, parentNodeId: 10n },
            { id: 30n, parentNodeId: 20n },
          ]),
          update: jest.fn(),
        },
      };
      await expect(
        build(prisma).updateNode(treeId, 10n, { parentNodeId: 30 }, orgId, 1n),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.phyloNode.update).not.toHaveBeenCalled();
    });

    it('allows a valid reparent that introduces no cycle', async () => {
      const prisma = {
        phyloTree: { findFirst: jest.fn().mockResolvedValue({ id: treeId }) },
        phyloNode: {
          findFirst: jest
            .fn()
            .mockResolvedValueOnce({ id: 30n, treeId, _count: { children: 0 } }) // findNodeById(30)
            .mockResolvedValueOnce({ id: 20n }), // parent 20 exists
          findMany: jest.fn().mockResolvedValue([
            { id: 10n, parentNodeId: null },
            { id: 20n, parentNodeId: 10n },
            { id: 30n, parentNodeId: 10n },
          ]),
          update: jest.fn().mockResolvedValue({ id: 30n, _count: { children: 0 } }),
        },
      };
      await build(prisma).updateNode(treeId, 30n, { parentNodeId: 20 }, orgId, 1n);
      expect(prisma.phyloNode.update).toHaveBeenCalled();
    });
  });
});
