import { Test, type TestingModule } from '@nestjs/testing';

import type { AuthUser } from '../../auth/jwt.strategy';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { BudgetController } from './budget.controller';
import { BudgetService } from './budget.service';
import type { CreateBudgetDto } from './dto/create-budget.dto';

const mockUser: AuthUser = {
  id: 1n,
  email: 'u@ols.fr',
  role: 'USER',
  isGuest: false,
  sessionId: 'sess',
};

const ORG = 1n;

function makeBudget(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(1),
    name: 'Budget labo',
    totalAmount: { toNumber: () => 1000 },
    currency: 'EUR',
    period: null,
    description: null,
    collectionId: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    deletedAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    categoryBudgetCaps: {},
    expenses: [],
    ...overrides,
  };
}

function makeExpense(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: BigInt(10),
    budgetId: BigInt(1),
    amount: { toNumber: () => 200 },
    category: 'REAGENTS',
    description: 'Milieu de culture',
    date: new Date('2024-01-15'),
    linkedItemId: null,
    notes: null,
    organizationId: BigInt(1),
    createdById: BigInt(1),
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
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
    findAllExpenses: jest.fn(),
    searchExpenses: jest.fn(),
    createExpense: jest.fn(),
    updateExpense: jest.fn(),
    deleteExpense: jest.fn(),
  };

  const module: TestingModule = await Test.createTestingModule({
    controllers: [BudgetController],
    providers: [{ provide: BudgetService, useValue: mockService }],
  })
    .overrideGuard(RequiresProTierGuard)
    .useValue({ canActivate: () => true })
    .compile();

  return {
    controller: module.get<BudgetController>(BudgetController),
    service: mockService,
  };
}

describe('BudgetController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('returns all budgets for the user', async () => {
      const { controller, service } = await buildController();
      service.findAll.mockResolvedValue([makeBudget()]);

      const result = await controller.findAll(ORG, mockUser);

      expect(service.findAll).toHaveBeenCalledWith(ORG, BigInt('1'));
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.name).toBe('Budget labo');
      expect(result.data[0]!.totalAmount).toBe(1000);
    });
  });

  describe('findPaged', () => {
    it('returns the requested page with pagination metadata', async () => {
      const { controller, service } = await buildController();
      service.findPaged.mockResolvedValue({
        content: [makeBudget()],
        totalElements: 1,
      });

      const result = await controller.findPaged(0, 20, ORG, mockUser);

      expect(service.findPaged).toHaveBeenCalledWith(ORG, BigInt('1'), 0, 20);
      expect(result.meta.totalElements).toBe(1);
      expect(result.meta.page).toBe(0);
      expect(result.meta.size).toBe(20);
      expect(result.data).toHaveLength(1);
    });
  });

  describe('findById', () => {
    it('returns the budget matching the ID', async () => {
      const { controller, service } = await buildController();
      service.findById.mockResolvedValue(makeBudget({ id: BigInt(5), name: 'Budget mycologie' }));

      const result = await controller.findById(5, ORG, mockUser);

      expect(service.findById).toHaveBeenCalledWith(BigInt(5), ORG, BigInt('1'));
      expect(result.id).toBe(5);
      expect(result.name).toBe('Budget mycologie');
    });
  });

  describe('create', () => {
    it('creates a budget and returns the created DTO', async () => {
      const { controller, service } = await buildController();
      service.create.mockResolvedValue(makeBudget({ name: 'Nouveau budget' }));
      const dto: CreateBudgetDto = {
        name: 'Nouveau budget',
        totalAmount: 500,
        currency: 'EUR',
      };

      const result = await controller.create(dto, ORG, mockUser);

      expect(service.create).toHaveBeenCalledWith(dto, ORG, BigInt('1'));
      expect(result.name).toBe('Nouveau budget');
    });
  });

  describe('delete', () => {
    it('calls the delete service with the correct identifiers', async () => {
      const { controller, service } = await buildController();
      service.delete.mockResolvedValue(undefined);

      await controller.delete(3, ORG, mockUser);

      expect(service.delete).toHaveBeenCalledWith(BigInt(3), ORG, BigInt('1'));
    });
  });

  describe('findAllExpenses', () => {
    it('returns the expenses for the requested budget', async () => {
      const { controller, service } = await buildController();
      service.findAllExpenses.mockResolvedValue([makeExpense()]);

      const result = await controller.findAllExpenses(1, ORG);

      expect(service.findAllExpenses).toHaveBeenCalledWith(BigInt(1), ORG);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
      expect(result.data[0]!.amount).toBe(200);
    });
  });
});
