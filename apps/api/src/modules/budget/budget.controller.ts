import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';

import { CurrentOrg } from '../../auth/current-org.decorator';
import { CurrentUser } from '../../auth/current-user.decorator';
import { DenyGuestGuard } from '../../auth/deny-guest.guard';
import type { AuthUser } from '../../auth/jwt.strategy';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequiresProTierGuard } from '../../auth/requires-pro-tier.guard';
import { BatchIdsDto } from '../../common/collection/batch-ids.dto';
import {
  ApiCollectionResponse,
  type Collection,
  toCollection,
} from '../../common/dto/collection.dto';
import { ApiPageResponse, type Page, toPage } from '../../common/dto/page.dto';
import { IdPipe, PagePipe, SizePipe } from '../../common/validation/parse-bounded-int.pipe';
import { RequiredQueryPipe } from '../../common/validation/required-query.pipe';
import { BudgetService } from './budget.service';
import { BudgetDto } from './dto/budget.dto';
import { BudgetExpenseDto } from './dto/budget-expense.dto';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { CreateBudgetExpenseDto } from './dto/create-budget-expense.dto';
import { UpdateBudgetDto } from './dto/update-budget.dto';
import { UpdateBudgetExpenseDto } from './dto/update-budget-expense.dto';

type BudgetModel = Awaited<ReturnType<BudgetService['findById']>>;
type BudgetExpenseModel = Awaited<ReturnType<BudgetService['findExpenseById']>>;

@ApiTags('Budgets')
@ApiBearerAuth()
@Controller('budgets')
@UseGuards(JwtAuthGuard, DenyGuestGuard, RequiresProTierGuard)
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  // ──────────────── Budget CRUD ────────────────

  @Get()
  @ApiOperation({ summary: 'List my budgets' })
  @ApiCollectionResponse(BudgetDto)
  async findAll(
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<BudgetDto>> {
    const budgets = await this.budgetService.findAll(organizationId, BigInt(user.id));
    return toCollection(budgets.map((b) => this.toBudgetDto(b)));
  }

  @Get('paged')
  @ApiOperation({ summary: 'List my budgets (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(BudgetDto)
  async findPaged(
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<BudgetDto>> {
    const result = await this.budgetService.findPaged(organizationId, BigInt(user.id), page, size);
    return toPage(
      result.content.map((b) => this.toBudgetDto(b)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search')
  @ApiOperation({ summary: 'Search budgets' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(BudgetDto)
  async search(
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Collection<BudgetDto>> {
    const budgets = await this.budgetService.search(organizationId, BigInt(user.id), query);
    return toCollection(budgets.map((b) => this.toBudgetDto(b)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get('search/paged')
  @ApiOperation({ summary: 'Search budgets (paginated)' })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  @ApiPageResponse(BudgetDto)
  async searchPaged(
    @Query('query', RequiredQueryPipe) query: string,
    @Query('page', PagePipe) page: number,
    @Query('size', SizePipe) size: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<BudgetDto>> {
    const result = await this.budgetService.searchPaged(
      organizationId,
      BigInt(user.id),
      query,
      page,
      size,
    );
    return toPage(
      result.content.map((b) => this.toBudgetDto(b)),
      { totalElements: result.totalElements, page, size },
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export budgets as CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportCsv(@Res() reply: Response, @CurrentOrg() organizationId: bigint): Promise<void> {
    const csv = await this.budgetService.exportCsv(organizationId);
    reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', 'attachment; filename="budgets-export.csv"')
      .send(csv);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a budget by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: BudgetDto })
  async findById(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<BudgetDto> {
    const budget = await this.budgetService.findById(BigInt(id), organizationId, BigInt(user.id));
    return this.toBudgetDto(budget);
  }

  @Post()
  @ApiOperation({ summary: 'Create a budget' })
  @ApiResponse({ status: 201, type: BudgetDto })
  async create(
    @Body() dto: CreateBudgetDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<BudgetDto> {
    const budget = await this.budgetService.create(dto, organizationId, BigInt(user.id));
    return this.toBudgetDto(budget);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a budget' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: BudgetDto })
  async update(
    @Param('id', IdPipe) id: number,
    @Body() dto: UpdateBudgetDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<BudgetDto> {
    const budget = await this.budgetService.update(
      BigInt(id),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toBudgetDto(budget);
  }

  @Delete('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete budgets in bulk (soft delete)' })
  @ApiResponse({ status: 200, description: 'Number of deleted budgets' })
  async batchDelete(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ deleted: number }> {
    const deleted = await this.budgetService.batchDelete(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { deleted };
  }

  @Post('batch/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore budgets in bulk' })
  @ApiResponse({ status: 200, description: 'Number of restored budgets' })
  async batchRestore(
    @Body() dto: BatchIdsDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<{ restored: number }> {
    const restored = await this.budgetService.batchRestore(
      dto.ids.map(BigInt),
      organizationId,
      BigInt(user.id),
    );
    return { restored };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a budget (soft delete)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.budgetService.delete(BigInt(id), organizationId, BigInt(user.id));
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore a deleted budget' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, type: BudgetDto })
  async restore(
    @Param('id', IdPipe) id: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<BudgetDto> {
    const budget = await this.budgetService.restore(BigInt(id), organizationId, BigInt(user.id));
    return this.toBudgetDto(budget);
  }

  // ──────────────── BudgetExpense (nested) ────────────────

  @Get(':budgetId/expenses')
  @ApiOperation({ summary: 'List expenses of a budget' })
  @ApiParam({ name: 'budgetId', type: Number })
  @ApiCollectionResponse(BudgetExpenseDto)
  async findAllExpenses(
    @Param('budgetId', IdPipe) budgetId: number,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<BudgetExpenseDto>> {
    const expenses = await this.budgetService.findAllExpenses(BigInt(budgetId), organizationId);
    return toCollection(expenses.map((e) => this.toExpenseDto(e)));
  }

  @Throttle({ search: { limit: 10, ttl: 60_000 } })
  @Get(':budgetId/expenses/search')
  @ApiOperation({ summary: 'Search expenses in a budget' })
  @ApiParam({ name: 'budgetId', type: Number })
  @ApiQuery({ name: 'query', required: true, type: String })
  @ApiCollectionResponse(BudgetExpenseDto)
  async searchExpenses(
    @Param('budgetId', IdPipe) budgetId: number,
    @Query('query', RequiredQueryPipe) query: string,
    @CurrentOrg() organizationId: bigint,
  ): Promise<Collection<BudgetExpenseDto>> {
    const expenses = await this.budgetService.searchExpenses(
      BigInt(budgetId),
      organizationId,
      query,
    );
    return toCollection(expenses.map((e) => this.toExpenseDto(e)));
  }

  @Post(':budgetId/expenses')
  @ApiOperation({ summary: 'Create an expense in a budget' })
  @ApiParam({ name: 'budgetId', type: Number })
  @ApiResponse({ status: 201, type: BudgetExpenseDto })
  async createExpense(
    @Param('budgetId', IdPipe) budgetId: number,
    @Body() dto: CreateBudgetExpenseDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<BudgetExpenseDto> {
    const expense = await this.budgetService.createExpense(
      BigInt(budgetId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toExpenseDto(expense);
  }

  @Put(':budgetId/expenses/:expenseId')
  @ApiOperation({ summary: 'Update an expense' })
  @ApiParam({ name: 'budgetId', type: Number })
  @ApiParam({ name: 'expenseId', type: Number })
  @ApiResponse({ status: 200, type: BudgetExpenseDto })
  async updateExpense(
    @Param('budgetId', IdPipe) budgetId: number,
    @Param('expenseId', IdPipe) expenseId: number,
    @Body() dto: UpdateBudgetExpenseDto,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<BudgetExpenseDto> {
    const expense = await this.budgetService.updateExpense(
      BigInt(budgetId),
      BigInt(expenseId),
      dto,
      organizationId,
      BigInt(user.id),
    );
    return this.toExpenseDto(expense);
  }

  @Delete(':budgetId/expenses/:expenseId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an expense (soft delete)' })
  @ApiParam({ name: 'budgetId', type: Number })
  @ApiParam({ name: 'expenseId', type: Number })
  @ApiResponse({ status: 204 })
  async deleteExpense(
    @Param('budgetId', IdPipe) budgetId: number,
    @Param('expenseId', IdPipe) expenseId: number,
    @CurrentOrg() organizationId: bigint,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    await this.budgetService.deleteExpense(
      BigInt(budgetId),
      BigInt(expenseId),
      organizationId,
      BigInt(user.id),
    );
  }

  // ──────────────── Mappers ────────────────

  private toBudgetDto(budget: BudgetModel): BudgetDto {
    const dto = new BudgetDto();
    dto.id = Number(budget.id);
    dto.name = budget.name;
    dto.totalAmount = budget.totalAmount.toNumber();
    dto.currency = budget.currency;
    dto.period = budget.period;
    dto.description = budget.description;

    dto.categoryBudgetCaps = (budget.categoryBudgetCaps ?? {}) as Record<string, number>;
    const totalSpent = budget.expenses.reduce((sum, e) => sum + e.amount.toNumber(), 0);
    dto.totalSpent = totalSpent;
    dto.remainingAmount = budget.totalAmount.toNumber() - totalSpent;
    dto.expenseCount = budget.expenses.length;
    dto.linkedProjectId = budget.linkedProjectId ? Number(budget.linkedProjectId) : null;
    dto.collectionId = budget.collectionId ? Number(budget.collectionId) : null;
    dto.organizationId = Number(budget.organizationId);
    dto.createdById = budget.createdById ? Number(budget.createdById) : null;
    dto.deletedAt = budget.deletedAt;
    dto.createdAt = budget.createdAt;
    dto.updatedAt = budget.updatedAt;
    return dto;
  }

  private toExpenseDto(expense: BudgetExpenseModel): BudgetExpenseDto {
    const dto = new BudgetExpenseDto();
    dto.id = Number(expense.id);
    dto.budgetId = Number(expense.budgetId);
    dto.amount = expense.amount.toNumber();
    dto.category = expense.category;
    dto.description = expense.description;
    dto.date = expense.date;
    dto.linkedItemId = expense.linkedItemId ? Number(expense.linkedItemId) : null;
    dto.notes = expense.notes;
    dto.organizationId = Number(expense.organizationId);
    dto.createdById = expense.createdById ? Number(expense.createdById) : null;
    dto.createdAt = expense.createdAt;
    dto.updatedAt = expense.updatedAt;
    return dto;
  }
}
