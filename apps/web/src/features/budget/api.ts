import {
  budgetControllerBatchDelete,
  budgetControllerCreate,
  budgetControllerCreateExpense,
  budgetControllerDelete,
  budgetControllerDeleteExpense,
  budgetControllerFindAll,
  budgetControllerFindAllExpenses,
  budgetControllerFindById,
  budgetControllerRestore,
  budgetControllerSearch,
  budgetControllerSearchExpenses,
  budgetControllerUpdate,
  budgetControllerUpdateExpense,
} from '@/api/generated/budgets/budgets';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  Budget,
  BudgetExpense,
  CreateBudgetExpenseRequest,
  CreateBudgetRequest,
  UpdateBudgetExpenseRequest,
  UpdateBudgetRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET API — backed by the orval-generated client (AgDR-0080)
//
// No `batchDelete`: the backend exposes no `DELETE /budgets/batch` route.
// Expenses are a sub-resource (list/search/create/update/delete); no single
// `getById` expense route exists (that FE method was a phantom).
// ═══════════════════════════════════════════════════════════════════════════

export const budgetApi = orvalCrudApi<Budget, CreateBudgetRequest, UpdateBudgetRequest>({
  getAll: () => budgetControllerFindAll().then((r) => r.data),
  getById: (id) => budgetControllerFindById(id),
  search: (query) => budgetControllerSearch({ query }).then((r) => r.data),
  create: (data) => budgetControllerCreate(data),
  update: (id, data) => budgetControllerUpdate(id, data),
  delete: (id) => budgetControllerDelete(id),
  restore: (id) => budgetControllerRestore(id),
  batchDelete: (ids) => budgetControllerBatchDelete({ ids }),
});

export const budgetExpenseApi = {
  getAll: (budgetId: number): Promise<ApiResult<BudgetExpense[]>> =>
    budgetControllerFindAllExpenses(budgetId).then((r) => ({ data: r.data })),

  search: (budgetId: number, query: string): Promise<ApiResult<BudgetExpense[]>> =>
    budgetControllerSearchExpenses(budgetId, { query }).then((r) => ({ data: r.data })),

  create: (budgetId: number, data: CreateBudgetExpenseRequest): Promise<ApiResult<BudgetExpense>> =>
    budgetControllerCreateExpense(budgetId, data).then((expense) => ({ data: expense })),

  update: (
    budgetId: number,
    expenseId: number,
    data: UpdateBudgetExpenseRequest,
  ): Promise<ApiResult<BudgetExpense>> =>
    budgetControllerUpdateExpense(budgetId, expenseId, data).then((expense) => ({ data: expense })),

  delete: (budgetId: number, expenseId: number) =>
    budgetControllerDeleteExpense(budgetId, expenseId),
};
