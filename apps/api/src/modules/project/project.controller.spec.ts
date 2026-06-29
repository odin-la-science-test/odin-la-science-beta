import { Test, type TestingModule } from '@nestjs/testing';

import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { ProjectController } from './project.controller';
import { ProjectService } from './project.service';

const mockUser = {
  id: '1',
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
} as any;

function makeProject(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'Projet bacteriologie',
    description: null,
    status: 'IN_PROGRESS',
    startDate: new Date('2024-01-01'),
    endDate: null,
    collectionId: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    deletedAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    _count: { members: 1, milestones: 0, experiments: 0 },
    ...overrides,
  };
}

function makeMilestone(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(10),
    projectId: BigInt(1),
    name: 'Jalon 1',
    dueDate: new Date('2024-06-01'),
    status: 'PENDING',
    description: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

function makeExperiment(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(20),
    projectId: BigInt(1),
    milestoneId: null,
    name: 'Experience A',
    protocol: null,
    status: 'PLANNED',
    kanbanStatus: 'TODO',
    assigneeId: null,
    assigneeName: null,
    startDate: null,
    endDate: null,
    notes: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

function makeMember(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(30),
    projectId: BigInt(1),
    userId: BigInt(2),
    role: 'VIEWER',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

async function buildController() {
  const mockService = {
    findAll: jest.fn(),
    findPaged: jest.fn(),
    search: jest.fn(),
    searchPaged: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    restore: jest.fn(),
    findAllMilestones: jest.fn(),
    searchMilestones: jest.fn(),
    findMilestoneById: jest.fn(),
    createMilestone: jest.fn(),
    updateMilestone: jest.fn(),
    deleteMilestone: jest.fn(),
    findAllExperiments: jest.fn(),
    searchExperiments: jest.fn(),
    findExperimentById: jest.fn(),
    createExperiment: jest.fn(),
    updateExperiment: jest.fn(),
    deleteExperiment: jest.fn(),
    findAllMembers: jest.fn(),
    createMember: jest.fn(),
    updateMember: jest.fn(),
    deleteMember: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [ProjectController],
    providers: [{ provide: ProjectService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<ProjectController>(ProjectController),
    service: mockService,
  };
}

describe('ProjectController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all projects for the user', async () => {
      const { controller, service } = await buildController();
      service.findAll.mockResolvedValue([makeProject()]);

      const result = await controller.findAll(1n, mockUser);

      expect(service.findAll).toHaveBeenCalledWith(1n, BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Projet bacteriologie');
      expect(result.data[0]!.status).toBe('IN_PROGRESS');
    });
  });

  describe('findById', () => {
    it('returns the project matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeProject({ id: BigInt(9), name: 'Projet mycologie' }));

      const result = await controller.findById(9, 1n, mockUser);

      expect(service.findById).toHaveBeenCalledWith(BigInt(9), 1n, BigInt('1'));
      expect(result.id).toBe(9);
      expect(result.name).toBe('Projet mycologie');
    });
  });

  describe('create', () => {
    it('creates a project and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeProject({ name: 'Nouveau projet' }));
      const dto = { name: 'Nouveau projet' } as any;

      const result = await controller.create(dto, 1n, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, 1n, BigInt('1'));
      expect(result.name).toBe('Nouveau projet');
    });
  });

  describe('delete', () => {
    it('calls the delete service with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(4, 1n, mockUser);

      expect(service.delete).toHaveBeenCalledWith(BigInt(4), 1n, BigInt('1'));
    });
  });

  describe('findAllMilestones', () => {
    it('returns the milestones for the requested project', async () => {
      const { controller, service } = await buildController();
      service.findAllMilestones.mockResolvedValue([makeMilestone()]);

      const result = await controller.findAllMilestones(1, 1n, mockUser);

      expect(service.findAllMilestones).toHaveBeenCalledWith(BigInt(1), 1n, BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Jalon 1');
    });
  });

  describe('createExperiment', () => {
    it('creates an experiment in the project and returns the DTO', async () => {
      const { controller, service } = await buildController();
      service.createExperiment.mockResolvedValue(makeExperiment({ name: 'Experience B' }));
      const dto = { name: 'Experience B' } as any;

      const result = await controller.createExperiment(1, dto, 1n, mockUser);

      expect(service.createExperiment).toHaveBeenCalledWith(BigInt(1), dto, 1n, BigInt('1'));
      expect(result.name).toBe('Experience B');
    });
  });

  describe('createMember', () => {
    it('adds a member to the project and returns the DTO', async () => {
      const { controller, service } = await buildController();
      service.createMember.mockResolvedValue(makeMember({ role: 'EDITOR' }));
      const dto = { userId: 2, role: 'EDITOR' } as any;

      const result = await controller.createMember(1, dto, 1n, mockUser);

      expect(service.createMember).toHaveBeenCalledWith(BigInt(1), dto, 1n, BigInt('1'));
      expect(result.role).toBe('EDITOR');
    });
  });
});
