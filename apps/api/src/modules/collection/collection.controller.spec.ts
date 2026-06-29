import { ForbiddenException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProForTeamSharingGuard } from '../../auth/requires-pro-for-team-sharing.guard';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { CollectionController } from './collection.controller';
import { CollectionService } from './collection.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'STUDENT',
  isGuest: false,
} as any;

// The caller's ACTIVE org, as resolved by @CurrentOrg from the JWT.
const ORG = 42n;

const mockCollection = {
  id: 1n,
  name: 'Test',
  moduleId: 'bacteriology',
  visibility: 'TEAM',
  editPolicy: 'OWNER_ONLY',
  forkable: true,
  system: false,
  defaultCollection: false,
  forkedFromId: null,
  organizationId: 42n,
  createdById: 1n,
  createdAt: new Date(),
  updatedAt: new Date(),
} as any;

const mockCollectionService = {
  findAccessible: jest.fn(),
  findPagedAccessible: jest.fn(),
  getOrCreateDefault: jest.fn(),
  canView: jest.fn(),
  findByIdUnscoped: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  fork: jest.fn(),
  listMembers: jest.fn(),
  addMember: jest.fn(),
  removeMember: jest.fn(),
};

async function buildController(): Promise<CollectionController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [CollectionController],
    providers: [{ provide: CollectionService, useValue: mockCollectionService }],
  })
    // The PRO-tier guards are exercised in their own unit specs; here we test the
    // controller's delegation, so stub them open (mirrors budget.controller.spec).
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .overrideGuard(RequiresProForTeamSharingGuard)
    .useValue({ canActivate: () => true })
    .compile();
  return module.get(CollectionController);
}

describe('CollectionController', () => {
  let controller: CollectionController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  it('findAll threads the caller org to findAccessible and returns CollectionDto[]', async () => {
    mockCollectionService.findAccessible.mockResolvedValue([mockCollection]);
    const result = await controller.findAll(mockUser, ORG, 'bacteriology');
    expect(mockCollectionService.findAccessible).toHaveBeenCalledWith(
      BigInt(mockUser.id),
      ORG,
      'bacteriology',
    );
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(1);
    expect(result.data[0]!.name).toBe(mockCollection.name);
    expect(result.data[0]!.moduleId).toBe(mockCollection.moduleId);
  });

  it('toDto exposes organizationId + createdById as numbers — no ownerId', async () => {
    mockCollectionService.findAccessible.mockResolvedValue([mockCollection]);
    const result = await controller.findAll(mockUser, ORG);
    const dto = result.data[0]!;
    expect(dto.organizationId).toBe(42);
    expect(dto.createdById).toBe(1);
    expect(dto).not.toHaveProperty('ownerId');
    expect(() => JSON.stringify(dto)).not.toThrow();
  });

  it('toDto maps a null createdById (creator left — attribution only) to null', async () => {
    mockCollectionService.findAccessible.mockResolvedValue([
      { ...mockCollection, createdById: null },
    ]);
    const result = await controller.findAll(mockUser, ORG);
    expect(result.data[0]!.createdById).toBeNull();
  });

  it('findPaged threads the caller org and returns a paginated response', async () => {
    mockCollectionService.findPagedAccessible.mockResolvedValue({
      content: [mockCollection],
      totalElements: 1,
    });
    const result = await controller.findPaged(mockUser, ORG, undefined, 0, 20);
    expect(mockCollectionService.findPagedAccessible).toHaveBeenCalledWith(
      BigInt(mockUser.id),
      ORG,
      0,
      20,
      undefined,
    );
    expect(result.data).toHaveLength(1);
    expect(result.meta.totalElements).toBe(1);
    expect(result.meta.page).toBe(0);
    expect(result.meta.size).toBe(20);
  });

  it('getOrCreateDefault threads the caller org (per-org default)', async () => {
    mockCollectionService.getOrCreateDefault.mockResolvedValue(mockCollection);
    const result = await controller.getOrCreateDefault('bacteriology', mockUser, ORG);
    expect(mockCollectionService.getOrCreateDefault).toHaveBeenCalledWith(
      'bacteriology',
      ORG,
      BigInt(mockUser.id),
    );
    expect(result.defaultCollection).toBe(false);
    expect(result.moduleId).toBe('bacteriology');
  });

  it('findById returns a CollectionDto if canView=true (org-aware check)', async () => {
    mockCollectionService.canView.mockResolvedValue(true);
    mockCollectionService.findByIdUnscoped.mockResolvedValue(mockCollection);
    const result = await controller.findById(1, mockUser, ORG);
    expect(mockCollectionService.canView).toHaveBeenCalledWith(BigInt(1), BigInt(mockUser.id), ORG);
    expect(mockCollectionService.findByIdUnscoped).toHaveBeenCalledWith(BigInt(1));
    expect(result.id).toBe(Number(mockCollection.id));
  });

  it('findById throws ForbiddenException if canView=false', async () => {
    mockCollectionService.canView.mockResolvedValue(false);
    await expect(controller.findById(1, mockUser, ORG)).rejects.toThrow(ForbiddenException);
    expect(mockCollectionService.findByIdUnscoped).not.toHaveBeenCalled();
  });

  it('create threads the caller org as the owning org', async () => {
    mockCollectionService.create.mockResolvedValue(mockCollection);
    const dto = {
      name: 'Test',
      moduleId: 'bacteriology',
      visibility: 'TEAM',
      editPolicy: 'OWNER_ONLY',
      forkable: true,
    } as any;
    const result = await controller.create(dto, mockUser, ORG);
    expect(mockCollectionService.create).toHaveBeenCalledWith(dto, ORG, BigInt(mockUser.id));
    expect(result.name).toBe(mockCollection.name);
  });

  it('update threads the caller org for the canEdit resolution', async () => {
    const updated = { ...mockCollection, name: 'Modifiée' };
    mockCollectionService.update.mockResolvedValue(updated);
    const dto = { name: 'Modifiée' } as any;
    const result = await controller.update(1, dto, mockUser, ORG);
    expect(mockCollectionService.update).toHaveBeenCalledWith(
      BigInt(1),
      dto,
      BigInt(mockUser.id),
      ORG,
    );
    expect(result.name).toBe('Modifiée');
  });

  it('delete calls collectionService.delete (creator-only, no org needed)', async () => {
    mockCollectionService.delete.mockResolvedValue(undefined);
    await controller.delete(1, mockUser);
    expect(mockCollectionService.delete).toHaveBeenCalledWith(BigInt(1), BigInt(mockUser.id));
  });

  it('fork threads the caller org as the fork destination', async () => {
    const forked = { ...mockCollection, id: 2n, forkedFromId: 1n };
    mockCollectionService.fork.mockResolvedValue(forked);
    const result = await controller.fork(1, mockUser, ORG);
    expect(mockCollectionService.fork).toHaveBeenCalledWith(BigInt(1), ORG, BigInt(mockUser.id));
    expect(result.forkedFromId).toBe(1);
  });

  it('listMembers (GET :id/members) threads the caller org and maps BigInt ids to numbers', async () => {
    const createdAt = new Date('2026-06-03T00:00:00Z');
    mockCollectionService.listMembers.mockResolvedValue([
      { id: 7n, collectionId: 1n, userId: 2n, role: 'VIEWER', createdAt },
    ]);
    const result = await controller.listMembers(1, mockUser, ORG);
    expect(mockCollectionService.listMembers).toHaveBeenCalledWith(
      BigInt(1),
      BigInt(mockUser.id),
      ORG,
    );
    expect(result).toEqual([{ id: 7, collectionId: 1, userId: 2, role: 'VIEWER', createdAt }]);
    expect(() => JSON.stringify(result)).not.toThrow();
  });

  it('addMember delegates to collectionService.addMember', async () => {
    mockCollectionService.addMember.mockResolvedValue({
      id: 1n,
      collectionId: 1n,
      userId: 2n,
      role: 'VIEWER',
      createdAt: new Date(),
    });
    const dto = { userId: 2, role: 'VIEWER' } as any;
    const result = await controller.addMember(1, dto, mockUser);
    expect(mockCollectionService.addMember).toHaveBeenCalledWith(
      BigInt(1),
      BigInt(2),
      'VIEWER',
      BigInt(mockUser.id),
    );
    expect(result).toBeDefined();
  });

  it('addMember maps BigInt ids to numbers (JSON-serializable, no 500)', async () => {
    mockCollectionService.addMember.mockResolvedValue({
      id: 7n,
      collectionId: 1n,
      userId: 2n,
      role: 'EDITOR',
      createdAt: new Date('2026-06-03T00:00:00Z'),
    });
    const dto = { userId: 2, role: 'EDITOR' } as any;
    const result = await controller.addMember(1, dto, mockUser);
    // Regression for #16: raw Prisma row has BigInt fields → JSON.stringify
    // throws → 500. The controller must map them to numbers.
    expect(result).toEqual({
      id: 7,
      collectionId: 1,
      userId: 2,
      role: 'EDITOR',
      createdAt: new Date('2026-06-03T00:00:00Z'),
    });
    expect(typeof result.id).toBe('number');
    expect(() => JSON.stringify(result)).not.toThrow();
  });

  it('removeMember delegates to collectionService.removeMember', async () => {
    mockCollectionService.removeMember.mockResolvedValue(undefined);
    await controller.removeMember(1, 2, mockUser);
    expect(mockCollectionService.removeMember).toHaveBeenCalledWith(
      BigInt(1),
      BigInt(2),
      BigInt(mockUser.id),
    );
  });
});
