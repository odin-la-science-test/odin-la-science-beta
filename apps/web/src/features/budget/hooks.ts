import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { budgetApi, budgetExpenseApi } from './api';
import type {
  Budget,
  CreateBudgetExpenseRequest,
  CreateBudgetRequest,
  UpdateBudgetExpenseRequest,
  UpdateBudgetRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET HOOKS - CRUD hooks for budgets + manual hooks for expenses
// ═══════════════════════════════════════════════════════════════════════════

// ─── Budgets (via factory) ───

const crud = createCrudHooks<Budget, CreateBudgetRequest, UpdateBudgetRequest>(
  budgetApi,
  'budgets',
  {
    optimistic: true,
    events: { created: 'budgets:created', updated: 'budgets:updated', deleted: 'budgets:deleted' },
    deleteErrorKey: 'budget.deleteError',
    moduleId: 'budget',
  },
);

export const budgetKeys = crud.keys;
export const useMyBudgets = crud.useList;
export const useBudgetDetail = crud.useDetail;
export const useSearchBudgets = crud.useSearch;
export const useCreateBudget = crud.useCreate;
export const useUpdateBudget = crud.useUpdate;
export const useDeleteBudget = crud.useDelete;
export const useRestoreBudget = crud.useRestore;
export const useBatchDeleteBudgets = crud.useBatchDelete;

// ─── Expenses (manual hooks scoped to budgetId) ───

export const expenseKeys = {
  all: (budgetId: number) => ['budget-expenses', budgetId] as const,
  search: (budgetId: number, query: string) =>
    ['budget-expenses', budgetId, 'search', query] as const,
};

export const useBudgetExpenses = (budgetId: number) =>
  useQuery({
    queryKey: expenseKeys.all(budgetId),
    queryFn: () => budgetExpenseApi.getAll(budgetId).then((res) => res.data),
    enabled: !!budgetId,
  });

export const useSearchExpenses = (budgetId: number, query: string) =>
  useQuery({
    queryKey: expenseKeys.search(budgetId, query),
    queryFn: () => budgetExpenseApi.search(budgetId, query).then((res) => res.data),
    enabled: !!budgetId && query.length >= 2,
  });

export function useCreateExpense(budgetId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBudgetExpenseRequest) =>
      budgetExpenseApi.create(budgetId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: expenseKeys.all(budgetId) }),
        qc.invalidateQueries({ queryKey: budgetKeys.all }),
      ]),
  });
}

export function useUpdateExpense(budgetId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ expenseId, data }: { expenseId: number; data: UpdateBudgetExpenseRequest }) =>
      budgetExpenseApi.update(budgetId, expenseId, data).then((res) => res.data),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: expenseKeys.all(budgetId) }),
        qc.invalidateQueries({ queryKey: budgetKeys.all }),
      ]),
  });
}

export function useDeleteExpense(budgetId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (expenseId: number) => budgetExpenseApi.delete(budgetId, expenseId),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: expenseKeys.all(budgetId) }),
        qc.invalidateQueries({ queryKey: budgetKeys.all }),
      ]),
  });
}
