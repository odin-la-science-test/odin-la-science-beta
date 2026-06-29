import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';

import { startTestPostgres, type TestPostgresHandle } from '../../../test/helpers/test-postgres';
import { AuditService } from '../../common/audit/audit.service';
import { CollectionAccessResolver } from '../../common/collection/collection-access.resolver';
import { PrismaService } from '../../prisma/prisma.service';
import { BudgetService } from './budget.service';

describe('BudgetService (integration)', () => {
  let pg: TestPostgresHandle;
  let service: BudgetService;
  let prisma: PrismaService;

  const ORG = 1n;
  const OTHER = 2n;
  const USER = 1n;

  beforeAll(async () => {
    pg = await startTestPostgres();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BudgetService,
        PrismaService,
        // Real resolver against the test DB (AgDR-LOCAL-0023 wiring).
        CollectionAccessResolver,
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(BudgetService);
    prisma = module.get(PrismaService);
    await prisma.onModuleInit();
  }, 60_000);

  afterAll(async () => {
    await prisma?.onApplicationShutdown();
    await pg.cleanup();
  }, 60_000);

  afterEach(async () => {
    await prisma.budgetExpense.deleteMany();
    await prisma.budget.deleteMany();
  });

  const budgetFixture = (name = 'Budget labo') => ({
    name,
    totalAmount: 5000,
    currency: 'EUR',
    organizationId: ORG,
  });

  const expenseFixture = (budgetId: bigint) => ({
    budgetId,
    amount: 120.5,
    category: 'Consommables',
    description: 'Pipettes 1 mL',
    date: new Date('2026-03-01'),
    organizationId: ORG,
  });

  // ─── Budget ─────────────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('returns the budgets for the owning org', async () => {
      await prisma.budget.createMany({
        data: [budgetFixture('B1'), budgetFixture('B2')],
      });
      await prisma.budget.create({
        data: { ...budgetFixture('Autre'), organizationId: OTHER },
      });

      const result = await service.findAll(ORG, USER);
      expect(result).toHaveLength(2);
      expect(result.every((b) => b.organizationId === ORG)).toBe(true);
    });

    it('excludes deleted budgets', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      await prisma.budget.update({
        where: { id: b.id },
        data: { deletedAt: new Date() },
      });

      const result = await service.findAll(ORG, USER);
      expect(result).toHaveLength(0);
    });
  });

  describe('findPaged', () => {
    it('returns a page with the total', async () => {
      await prisma.budget.createMany({
        data: [budgetFixture('B1'), budgetFixture('B2'), budgetFixture('B3')],
      });

      const result = await service.findPaged(ORG, USER, 0, 2);

      expect(result.content).toHaveLength(2);
      expect(result.totalElements).toBe(3);
    });
  });

  describe('findById', () => {
    it('returns the budget', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      const result = await service.findById(b.id, ORG, USER);
      expect(result.name).toBe('Budget labo');
    });

    it('throws NotFoundException if not found', async () => {
      await expect(service.findById(9999n, ORG, USER)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException if wrong org', async () => {
      const b = await prisma.budget.create({
        data: { ...budgetFixture(), organizationId: OTHER },
      });
      await expect(service.findById(b.id, ORG, USER)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates a budget with default values', async () => {
      const result = await service.create({ name: 'Budget test', totalAmount: 1000 }, ORG, USER);
      expect(result.name).toBe('Budget test');
      expect(result.currency).toBe('EUR');
      expect(result.organizationId).toBe(ORG);
      expect(result.createdById).toBe(USER);
    });
  });

  describe('update', () => {
    it('updates the name and amount', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });

      const result = await service.update(
        b.id,
        { name: 'Budget modifie', totalAmount: 9000 },
        ORG,
        USER,
      );

      expect(result.name).toBe('Budget modifie');
      expect(Number(result.totalAmount)).toBe(9000);
    });

    it('throws NotFoundException if not found', async () => {
      await expect(service.update(9999n, { name: 'x' }, ORG, USER)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('performs a soft delete', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });

      await service.delete(b.id, ORG, USER);

      const found = await prisma.budget.findUnique({ where: { id: b.id } });
      expect(found?.deletedAt).not.toBeNull();
    });
  });

  describe('restore', () => {
    it('restores a deleted budget', async () => {
      const b = await prisma.budget.create({
        data: { ...budgetFixture(), deletedAt: new Date() },
      });

      const result = await service.restore(b.id, ORG, USER);
      expect(result.deletedAt).toBeNull();
    });

    it('throws NotFoundException if deleted budget not found', async () => {
      await expect(service.restore(9999n, ORG, USER)).rejects.toThrow(NotFoundException);
    });
  });

  describe('search', () => {
    it('finds by name case-insensitively', async () => {
      await prisma.budget.create({
        data: { ...budgetFixture('Budget Proteomique'), organizationId: ORG },
      });

      const result = await service.search(ORG, USER, 'proteomique');
      expect(result).toHaveLength(1);
    });

    it('does not return deleted budgets', async () => {
      await prisma.budget.create({
        data: { ...budgetFixture('Supprime'), deletedAt: new Date() },
      });

      const result = await service.search(ORG, USER, 'Supprime');
      expect(result).toHaveLength(0);
    });
  });

  // ─── BudgetExpense ───────────────────────────────────────────────────────────

  describe('verifyBudgetOwnership', () => {
    it('throws ForbiddenException if wrong org', async () => {
      const b = await prisma.budget.create({
        data: { ...budgetFixture(), organizationId: OTHER },
      });
      await expect(service.verifyBudgetOwnership(b.id, ORG)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findAllExpenses', () => {
    it('returns the expenses for the budget', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      await prisma.budgetExpense.createMany({
        data: [expenseFixture(b.id), expenseFixture(b.id)],
      });

      const result = await service.findAllExpenses(b.id, ORG);
      expect(result).toHaveLength(2);
    });

    it('throws ForbiddenException if wrong org', async () => {
      const b = await prisma.budget.create({
        data: { ...budgetFixture(), organizationId: OTHER },
      });
      await expect(service.findAllExpenses(b.id, ORG)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('createExpense', () => {
    it('creates an expense linked to the budget', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });

      const result = await service.createExpense(
        b.id,
        {
          amount: 75,
          category: 'Reactifs',
          description: 'Gel agarose',
          date: '2026-03-10',
        },
        ORG,
        USER,
      );

      expect(Number(result.amount)).toBe(75);
      expect(result.budgetId).toBe(b.id);
    });
  });

  describe('findExpenseById', () => {
    it('returns the expense', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      const e = await prisma.budgetExpense.create({
        data: expenseFixture(b.id),
      });

      const result = await service.findExpenseById(b.id, e.id, ORG);
      expect(result.id).toBe(e.id);
    });

    it('throws NotFoundException if expense not found', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      await expect(service.findExpenseById(b.id, 9999n, ORG)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateExpense', () => {
    it('updates the amount', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      const e = await prisma.budgetExpense.create({
        data: expenseFixture(b.id),
      });

      const result = await service.updateExpense(b.id, e.id, { amount: 999 }, ORG, USER);
      expect(Number(result.amount)).toBe(999);
    });
  });

  describe('deleteExpense', () => {
    it('soft-deletes the expense (stamps deletedAt, excluded from reads)', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      const e = await prisma.budgetExpense.create({
        data: expenseFixture(b.id),
      });

      await service.deleteExpense(b.id, e.id, ORG, USER);

      // Row is retained for audit but carries a deletedAt stamp...
      const found = await prisma.budgetExpense.findUnique({
        where: { id: e.id },
      });
      expect(found).not.toBeNull();
      expect(found!.deletedAt).toBeInstanceOf(Date);

      // ...and is excluded from the org-facing read path.
      const all = await service.findAllExpenses(b.id, ORG);
      expect(all).toHaveLength(0);
    });
  });

  describe('searchExpenses', () => {
    it('filters by category case-insensitively', async () => {
      const b = await prisma.budget.create({ data: budgetFixture() });
      await prisma.budgetExpense.create({
        data: { ...expenseFixture(b.id), category: 'Consommables' },
      });
      await prisma.budgetExpense.create({
        data: { ...expenseFixture(b.id), category: 'Materiel' },
      });

      const result = await service.searchExpenses(b.id, ORG, 'consommables');
      expect(result).toHaveLength(1);
    });
  });
});
