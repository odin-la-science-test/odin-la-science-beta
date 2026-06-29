import { createDrilldownPage } from '@/lib/create-drilldown-page';
import { formatCurrency } from '@/lib/format';
import { defineEditable } from '@/lib/module-registry/types';

import { getExpenseCardConfig, getExpenseColumns } from '../config';
import { useBudgetDetail, useBudgetExpenses, useUpdateExpense } from '../hooks';
import type { Budget, BudgetExpense, UpdateBudgetExpenseRequest } from '../types';
import { ExpenseDetailPanel } from './expense-detail';
import { ExpenseEditor } from './expense-editor';

// ═══════════════════════════════════════════════════════════════════════════
// EXPENSES PAGE - Drill-down page listing expenses of a specific budget
// ═══════════════════════════════════════════════════════════════════════════

export const ExpensesPage = createDrilldownPage<Budget, BudgetExpense>({
  moduleKey: 'budget-expenses',
  icon: 'receipt',
  parentRoute: '/lab/budget',

  useParentDetail: useBudgetDetail,
  getParentName: (b) => b.name,

  useData: useBudgetExpenses,
  columns: (data, t) => getExpenseColumns(data, t, 'EUR'),
  cardConfig: (t) => getExpenseCardConfig(t, 'EUR'),
  defaultSort: { key: 'date', direction: 'desc' },
  // AgDR-LOCAL-0021
  collection: {
    views: ['table', 'cards', 'calendar'],
    calendar: { dateField: 'date' },
    // AgDR-LOCAL-0021 §3 / AgDR-0202: which fields are editable in-view (table cell).
    editable: { fields: defineEditable<UpdateBudgetExpenseRequest>({ description: true }) },
  },
  // In-view edit channel (AgDR-LOCAL-0021 §3). useUpdateExpense has an {expenseId,data}
  // shape, so it is adapted inline here rather than via buildFieldPatch.
  useFieldPatch: (parentId) => {
    const update = useUpdateExpense(parentId);
    return (item, fields) =>
      update.mutate({
        expenseId: item.id,
        data: fields as unknown as Parameters<typeof update.mutate>[0]['data'],
      });
  },

  // AgDR-LOCAL-0021 §5: favourite carries a human label (the expense description —
  // the same field the detail panel uses as its title — enriched with the formatted
  // amount, falling back to `Expense #<id>` only when an expense is genuinely
  // description-less) and a deep-link. Expenses have no standalone detail route: they
  // open in the side panel of the parent budget's expenses page `/lab/budget/:budgetId`,
  // keyed by `item.budgetId`, so a restored favourite lands on the right budget.
  entityActions: {
    favorite: {
      getLabel: (item: BudgetExpense) =>
        item.description
          ? `${item.description} — ${formatCurrency(item.amount)}`
          : `Expense #${item.id}`,
      getRoute: (item: BudgetExpense) => `/lab/budget/${item.budgetId}`,
    },
  },

  renderDetail: ({ item, onClose }) => <ExpenseDetailPanel expense={item} onClose={onClose} />,
  renderEditor: ({ onSaved, onCancel, moduleKey, parentId }) => (
    <ExpenseEditor
      onSaved={onSaved}
      onCancel={onCancel}
      moduleKey={moduleKey}
      parentId={parentId}
    />
  ),
  newItemConfig: {
    labelKey: 'budget.expense.newExpense',
    createTitle: 'budget.expense.createTitle',
  },

  translations: (t, parentName) => ({
    title: parentName ? `${parentName} — ${t('budget.expenses')}` : t('budget.expenses'),
    searchPlaceholder: t('budget.expense.searchPlaceholder'),
    loading: t('common.loading'),
    error: t('modules.loadError'),
    errorDesc: t('modules.loadErrorDesc'),
    emptyTitle: t('budget.expense.emptyTitle'),
    emptyDatabase: t('budget.expense.emptyDesc'),
    searchNoResults: (query: string) => t('modules.searchNoResults', { query }),
    filterNoMatch: t('modules.filterNoMatch'),
  }),
});
