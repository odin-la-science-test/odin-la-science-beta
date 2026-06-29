import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { type CreatePhyloTreeDto } from './dto/create-phylo-tree.dto';
import { PhylogenyController } from './phylogeny.controller';
import { PhylogenyService } from './phylogeny.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

const orgId = 1n;

function makeTree(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'Arbre Bacillus',
    method: 'NEIGHBOR_JOINING',
    drawingMode: 'RECTANGULAR',
    description: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    deletedAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    _count: { nodes: 0 },
    ...overrides,
  };
}

function makeNode(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(10),
    treeId: BigInt(1),
    label: 'Bacillus subtilis',
    parentNodeId: null,
    branchLength: null,
    linkedSpeciesModule: null,
    linkedSpeciesId: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    _count: { children: 0 },
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findAllTrees: jest.fn(),
    findTreesPaged: jest.fn(),
    searchTrees: jest.fn(),
    searchTreesPaged: jest.fn(),
    findTreeById: jest.fn(),
    createTree: jest.fn(),
    updateTree: jest.fn(),
    deleteTree: jest.fn(),
    restoreTree: jest.fn(),
    findAllNodes: jest.fn(),
    createNode: jest.fn(),
    searchNodes: jest.fn(),
    findNodeById: jest.fn(),
    updateNode: jest.fn(),
    deleteNode: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [PhylogenyController],
    providers: [{ provide: PhylogenyService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<PhylogenyController>(PhylogenyController),
    service: mockService,
  };
}

describe('PhylogenyController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAllTrees', () => {
    it('returns all phylogenetic trees for the user', async () => {
      const { controller, service } = await buildController();
      service.findAllTrees.mockResolvedValue([makeTree()]);

      const result = await controller.findAllTrees(orgId);

      expect(service.findAllTrees).toHaveBeenCalledWith(orgId);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Arbre Bacillus');
    });
  });

  describe('findTreesPaged', () => {
    it('returns the requested page with pagination metadata', async () => {
      const { controller, service } = await buildController();
      service.findTreesPaged.mockResolvedValue({
        content: [makeTree()],
        totalElements: 5,
      });

      const result = await controller.findTreesPaged(0, 20, orgId);

      expect(service.findTreesPaged).toHaveBeenCalledWith(orgId, 0, 20);
      expect(result.meta.totalElements).toBe(5);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
      expect(result.data).toHaveLength(1);
    });
  });

  describe('findTreeById', () => {
    it('returns the tree matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findTreeById.mockResolvedValue(
        makeTree({ id: BigInt(3), name: 'Arbre Aspergillus' }),
      );

      const result = await controller.findTreeById(3, orgId);

      expect(service.findTreeById).toHaveBeenCalledWith(BigInt(3), orgId);
      expect(result.id).toBe(3);
      expect(result.name).toBe('Arbre Aspergillus');
    });
  });

  describe('createTree', () => {
    it('creates a tree and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.createTree.mockResolvedValue(makeTree({ name: 'Nouvel arbre' }));
      const dto: CreatePhyloTreeDto = { name: 'Nouvel arbre', method: 'NJ' };

      const result = await controller.createTree(dto, orgId, mockUser);

      expect(service.createTree).toHaveBeenCalledWith(dto, orgId, BigInt('1'));
      expect(result.name).toBe('Nouvel arbre');
    });
  });

  describe('deleteTree', () => {
    it('deletes a tree and returns nothing', async () => {
      const { controller, service } = await buildController();
      service.deleteTree.mockResolvedValue(undefined);

      await controller.deleteTree(1, orgId, mockUser);

      expect(service.deleteTree).toHaveBeenCalledWith(BigInt(1), orgId, BigInt('1'));
    });
  });

  describe('findAllNodes', () => {
    it('returns all nodes of a tree', async () => {
      const { controller, service } = await buildController();
      service.findAllNodes.mockResolvedValue([
        makeNode(),
        makeNode({ id: BigInt(11), label: 'Bacillus cereus' }),
      ]);

      const result = await controller.findAllNodes(1, orgId);

      expect(service.findAllNodes).toHaveBeenCalledWith(BigInt(1), orgId);
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect(result.data[0]!.label).toBe('Bacillus subtilis');
    });
  });
});
