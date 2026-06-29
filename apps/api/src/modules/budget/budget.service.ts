import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Budget, BudgetExpense, Prisma } from '@prisma/client';

import { AuditService } from '../../common/audit/audit.service';
import { resolveOptionalBigInt } from '../../common/coerce-optional';
import {
  BaseCollectionService,
  type CollectionDelegate,
} from '../../common/collection/base-collection.service';
import {
  CollectionAccessResolver,
  orgOrCollectionScope,
} from '../../common/collection/collection-access.resolver';
import { escapeCsvCell } from '../../common/csv/escape-csv';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { CreateBudgetExpenseDto } from './dto/create-budget-expense.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';
import { UpdateBudgetExpenseDto } from './dto/update-budget-expense.dto';

// Budget reads carry the expense amounts so the DTO can report the spending
// stats (totalSpent / remainingAmount / expenseCount) the frontend shows.
const budgetInclude = {
  expenses: { where: { deletedAt: null }, select: { amount: true } },
} satisfies Prisma.BudgetInclude;

export type BudgetWithExpenses = Prisma.BudgetGetPayload<{
  include: typeof budgetInclude;
}>;

@Injectable()
export class BudgetService extends BaseCollectionService {
  protected readonly entityType = 'budget';
  protected get delegate(): CollectionDelegate {
    return this.prisma.budget;
  }

  /** Catalogue key (module-catalogue.ts) for collection-inheritance resolution. */
  private readonly moduleKey = 'budget';

  constructor(
    private readonly prisma: PrismaService,
    private readonly collectionAccess: CollectionAccessResolver,
    audit: AuditService,
  ) {
    super(audit);
  }

  /**
   * Org-scoped lookup with the collection-EDITOR fallback (AgDR-LOCAL-0023): a
   * non-owner-org caller may mutate a record filed into a collection they can
   * edit. One extra query only on the fallback path.
   */
  private async findEditable(id: bigint, organizationId: bigint, userId: bigint): Promise<Budget> {
    const budget = await this.prisma.budget.findFirst({
      where: { id, organizationId, deletedAt: null },
    });
    if (budget) return budget;
    const shared = await this.prisma.budget.findFirst({ where: { id, deletedAt: null } });
    if (
      shared &&
      (await this.collectionAccess.canEditCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Budget ${id} not found`);
  }

  /**
   * Filing a record into a collection is a write to that collection's content
   * (AgDR-LOCAL-0023) — require EDITOR-level access on the target collection.
   */
  private async assertCollectionAssignable(
    collectionId: number | null | undefined,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    if (!collectionId) return;
    const allowed = await this.collectionAccess.canEditCollection(BigInt(collectionId), userId, [
      organizationId,
    ]);
    if (!allowed) {
      throw new BadRequestException('Invalid collection');
    }
  }

  // ──────────────── Budget ────────────────

  async findAll(organizationId: bigint, userId: bigint): Promise<BudgetWithExpenses[]> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return this.prisma.budget.findMany({
      where: { deletedAt: null, AND: [orgOrCollectionScope(organizationId, viewable)] },
      orderBy: { createdAt: 'desc' },
      include: budgetInclude,
    });
  }

  async findPaged(
    organizationId: bigint,
    userId: bigint,
    page: number,
    size: number,
  ): Promise<{ content: BudgetWithExpenses[]; totalElements: number }> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    const where: Prisma.BudgetWhereInput = {
      deletedAt: null,
      AND: [orgOrCollectionScope(organizationId, viewable)],
    };
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.budget.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: budgetInclude,
      }),
      this.prisma.budget.count({ where }),
    ]);
    return { content, totalElements };
  }

  async findById(id: bigint, organizationId: bigint, userId: bigint): Promise<BudgetWithExpenses> {
    const budget = await this.prisma.budget.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: budgetInclude,
    });
    if (budget) return budget;
    // AgDR-LOCAL-0023 fallback: visible when filed into a collection the caller may view.
    const shared = await this.prisma.budget.findFirst({
      where: { id, deletedAt: null },
      include: budgetInclude,
    });
    if (
      shared &&
      (await this.collectionAccess.canViewCollection(shared.collectionId, userId, [organizationId]))
    ) {
      return shared;
    }
    throw new NotFoundException(`Budget ${id} not found`);
  }

  private async buildSearchWhere(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<Prisma.BudgetWhereInput> {
    const viewable = await this.collectionAccess.viewableCollectionIdsForModule(
      userId,
      [organizationId],
      this.moduleKey,
    );
    return {
      deletedAt: null,
      // AND-composed so the access-scope OR and the text-search OR never merge.
      AND: [
        orgOrCollectionScope(organizationId, viewable),
        {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    };
  }

  async search(
    organizationId: bigint,
    userId: bigint,
    query: string,
  ): Promise<BudgetWithExpenses[]> {
    return this.prisma.budget.findMany({
      where: await this.buildSearchWhere(organizationId, userId, query),
      orderBy: { createdAt: 'desc' },
      include: budgetInclude,
    });
  }

  async searchPaged(
    organizationId: bigint,
    userId: bigint,
    query: string,
    page: number,
    size: number,
  ): Promise<{ content: BudgetWithExpenses[]; totalElements: number }> {
    const where = await this.buildSearchWhere(organizationId, userId, query);
    const [content, totalElements] = await this.prisma.$transaction([
      this.prisma.budget.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: page * size,
        take: size,
        include: budgetInclude,
      }),
      this.prisma.budget.count({ where }),
    ]);
    return { content, totalElements };
  }

  async create(
    dto: CreateBudgetDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<BudgetWithExpenses> {
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const created = await this.prisma.budget.create({
      data: {
        name: dto.name,
        totalAmount: dto.totalAmount,
        currency: dto.currency ?? 'EUR',
        period: dto.period ?? null,
        description: dto.description ?? null,
        linkedProjectId: dto.linkedProjectId ? BigInt(dto.linkedProjectId) : null,
        categoryBudgetCaps: dto.categoryBudgetCaps ?? {},
        collectionId: dto.collectionId ? BigInt(dto.collectionId) : null,
        organizationId,
        createdById: userId,
      },
      include: budgetInclude,
    });
    await this.recordActivity('create', userId, String(created.id), undefined, organizationId);
    return created;
  }

  async update(
    id: bigint,
    dto: UpdateBudgetDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<BudgetWithExpenses> {
    await this.findEditable(id, organizationId, userId);
    await this.assertCollectionAssignable(dto.collectionId, organizationId, userId);
    const updated = await this.prisma.budget.update({
      where: { id },
      data: {
        name: dto.name,
        totalAmount: dto.totalAmount,
        currency: dto.currency,
        period: dto.period,
        description: dto.description,
        linkedProjectId: resolveOptionalBigInt(dto.linkedProjectId),
        categoryBudgetCaps: dto.categoryBudgetCaps,
        collectionId: resolveOptionalBigInt(dto.collectionId),
      },
      include: budgetInclude,
    });
    await this.recordActivity('update', userId, String(id), undefined, organizationId);
    return updated;
  }

  async delete(id: bigint, organizationId: bigint, userId: bigint): Promise<void> {
    await this.findEditable(id, organizationId, userId);
    await this.prisma.budget.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity('delete', userId, String(id), undefined, organizationId);
  }

  async restore(id: bigint, organizationId: bigint, userId: bigint): Promise<BudgetWithExpenses> {
    const budget = await this.prisma.budget.findFirst({
      where: { id, organizationId, deletedAt: { not: null } },
    });
    if (!budget) {
      throw new NotFoundException(`Deleted budget ${id} not found`);
    }
    const restored = await this.prisma.budget.update({
      where: { id },
      data: { deletedAt: null },
      include: budgetInclude,
    });
    await this.recordActivity('restore', userId, String(id), undefined, organizationId);
    return restored;
  }

  // ──────────────── BudgetExpense ────────────────

  async verifyBudgetOwnership(budgetId: bigint, organizationId: bigint): Promise<Budget> {
    const budget = await this.prisma.budget.findFirst({
      where: { id: budgetId, organizationId, deletedAt: null },
    });
    if (!budget) {
      throw new ForbiddenException(`Access to budget ${budgetId} denied`);
    }
    return budget;
  }

  async findAllExpenses(budgetId: bigint, organizationId: bigint): Promise<BudgetExpense[]> {
    await this.verifyBudgetOwnership(budgetId, organizationId);
    return this.prisma.budgetExpense.findMany({
      where: { budgetId, deletedAt: null },
      orderBy: { date: 'desc' },
    });
  }

  async searchExpenses(
    budgetId: bigint,
    organizationId: bigint,
    query: string,
  ): Promise<BudgetExpense[]> {
    await this.verifyBudgetOwnership(budgetId, organizationId);
    return this.prisma.budgetExpense.findMany({
      where: {
        budgetId,
        deletedAt: null,
        OR: [
          { category: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { date: 'desc' },
    });
  }

  async findExpenseById(
    budgetId: bigint,
    expenseId: bigint,
    organizationId: bigint,
  ): Promise<BudgetExpense> {
    await this.verifyBudgetOwnership(budgetId, organizationId);
    const expense = await this.prisma.budgetExpense.findFirst({
      where: { id: expenseId, budgetId, deletedAt: null },
    });
    if (!expense) {
      throw new NotFoundException(`Expense ${expenseId} not found in budget ${budgetId}`);
    }
    return expense;
  }

  async createExpense(
    budgetId: bigint,
    dto: CreateBudgetExpenseDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<BudgetExpense> {
    await this.verifyBudgetOwnership(budgetId, organizationId);
    const created = await this.prisma.budgetExpense.create({
      data: {
        budgetId,
        amount: dto.amount,
        category: dto.category,
        description: dto.description,
        date: new Date(dto.date),
        linkedItemId: dto.linkedItemId ? BigInt(dto.linkedItemId) : null,
        notes: dto.notes ?? null,
        organizationId,
        createdById: userId,
      },
    });
    await this.recordActivity(
      'expense.create',
      userId,
      String(created.id),
      undefined,
      organizationId,
    );
    return created;
  }

  async updateExpense(
    budgetId: bigint,
    expenseId: bigint,
    dto: UpdateBudgetExpenseDto,
    organizationId: bigint,
    userId: bigint,
  ): Promise<BudgetExpense> {
    await this.findExpenseById(budgetId, expenseId, organizationId);
    const updated = await this.prisma.budgetExpense.update({
      where: { id: expenseId },
      data: {
        amount: dto.amount,
        category: dto.category,
        description: dto.description,
        date: dto.date ? new Date(dto.date) : undefined,
        linkedItemId: resolveOptionalBigInt(dto.linkedItemId),
        notes: dto.notes,
      },
    });
    await this.recordActivity(
      'expense.update',
      userId,
      String(expenseId),
      undefined,
      organizationId,
    );
    return updated;
  }

  async deleteExpense(
    budgetId: bigint,
    expenseId: bigint,
    organizationId: bigint,
    userId: bigint,
  ): Promise<void> {
    await this.findExpenseById(budgetId, expenseId, organizationId);
    // Soft delete per CONVENTIONS.md (api) §Services + AgDR-LOCAL-0032 §1: the
    // schema carries `deletedAt`, so reads filter it and deletes stamp it.
    await this.prisma.budgetExpense.update({
      where: { id: expenseId },
      data: { deletedAt: new Date() },
    });
    await this.recordActivity(
      'expense.delete',
      userId,
      String(expenseId),
      undefined,
      organizationId,
    );
  }

  async exportCsv(organizationId: bigint): Promise<string> {
    const entries = await this.prisma.budget.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const header = 'id,name,totalAmount,currency,period,description,createdAt,updatedAt';
    const rows = entries.map((e) =>
      [
        e.id.toString(),
        escapeCsvCell(e.name),
        e.totalAmount.toString(),
        escapeCsvCell(e.currency),
        escapeCsvCell(e.period ?? ''),
        escapeCsvCell(e.description ?? ''),
        e.createdAt.toISOString(),
        e.updatedAt.toISOString(),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}
