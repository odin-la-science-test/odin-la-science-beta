import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, StatItem } from '@/components/modules/types';
import { formatCurrency } from '@/lib/format';
import { toDisplay } from '@/lib/to-display';

import type { Budget, BudgetExpense } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

/** Get semantic color token based on remaining percentage (health of the budget) */
function getRemainingColor(remaining: number, total: number): string {
  if (total <= 0) return 'text-muted-foreground';
  const percent = (remaining / total) * 100;
  if (percent > 50) return 'text-success';
  if (percent >= 20) return 'text-warning';
  return 'text-destructive';
}

// ─── Budget Columns ───

export function getBudgetColumns(_data: Budget[], t: TFunction): ColumnDef<Budget>[] {
  return [
    {
      key: 'name',
      header: t('budget.name'),
      sortable: true,
      render: (value) => <span className="truncate font-medium">{toDisplay(value)}</span>,
    },
    {
      key: 'period',
      header: t('budget.period'),
      sortable: true,
      width: '120px',
      render: (value) => {
        const period = typeof value === 'string' ? value : null;
        if (!period) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="secondary" size="sm">
            {period}
          </Badge>
        );
      },
    },
    {
      key: 'totalAmount',
      header: t('budget.totalAmount'),
      sortable: true,
      width: '140px',
      render: (value, item) => (
        <span className="text-sm font-medium">{formatCurrency(Number(value), item.currency)}</span>
      ),
    },
    {
      key: 'totalSpent',
      header: t('budget.totalSpent'),
      sortable: true,
      width: '140px',
      render: (value, item) => (
        <span className="text-sm text-muted-foreground">
          {formatCurrency(Number(value), item.currency)}
        </span>
      ),
    },
    {
      key: 'remainingAmount',
      header: t('budget.remainingAmount'),
      sortable: true,
      width: '140px',
      render: (value, item) => {
        const budget = item;
        return (
          <span
            className={`text-sm font-medium ${getRemainingColor(Number(value), budget.totalAmount)}`}
          >
            {formatCurrency(Number(value), budget.currency)}
          </span>
        );
      },
    },
    {
      key: 'expenseCount',
      header: t('budget.expenseCount'),
      sortable: true,
      width: '100px',
      render: (value) => <span className="text-sm text-muted-foreground">{toDisplay(value)}</span>,
    },
  ];
}

// ─── Budget Card Config ───

export function getBudgetCardConfig(t: TFunction): CardConfig<Budget> {
  return {
    titleField: 'name',
    descriptionField: 'description',
    infoFields: [
      {
        key: 'totalAmount',
        label: t('budget.totalAmount'),
        render: (value, item) => (
          <span className="text-xs font-medium">
            {formatCurrency(Number(value), item.currency)}
          </span>
        ),
      },
      {
        key: 'remainingAmount',
        label: t('budget.remainingAmount'),
        render: (value, item) => {
          const budget = item;
          return (
            <span
              className={`text-xs font-medium ${getRemainingColor(Number(value), budget.totalAmount)}`}
            >
              {formatCurrency(Number(value), budget.currency)}
            </span>
          );
        },
      },
    ],
  };
}

// ─── Budget Stats ───

export function computeBudgetStats(data: Budget[], t: TFunction): StatItem[] {
  const total = data.length;
  const totalSpent = data.reduce((sum, b) => sum + (b.totalSpent ?? 0), 0);
  const totalBudgeted = data.reduce((sum, b) => sum + (b.totalAmount ?? 0), 0);
  const avgUtilization = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

  return [
    { label: t('budget.stats.budgets'), value: total },
    { label: t('budget.stats.totalSpent'), value: `${formatCurrency(totalSpent, 'EUR')}` },
    { label: t('budget.stats.avgUtilization'), value: `${avgUtilization}%` },
  ];
}

// ─── Expense Columns ───

export function getExpenseColumns(
  _data: BudgetExpense[],
  t: TFunction,
  currency = 'EUR',
): ColumnDef<BudgetExpense>[] {
  return [
    {
      key: 'date',
      header: t('budget.expense.date'),
      sortable: true,
      width: '120px',
      render: (value) => (
        <span className="text-sm text-muted-foreground">
          {new Date(toDisplay(value)).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      key: 'category',
      header: t('budget.expense.category'),
      sortable: true,
      width: '140px',
      render: (value) => (
        <Badge variant="secondary" size="sm">
          {toDisplay(value)}
        </Badge>
      ),
    },
    {
      key: 'description',
      header: t('budget.expense.description'),
      sortable: true,
      render: (value) => <span className="truncate text-sm">{toDisplay(value)}</span>,
    },
    {
      key: 'amount',
      header: t('budget.expense.amount'),
      sortable: true,
      width: '130px',
      render: (value) => (
        <span className="text-sm font-medium">{formatCurrency(Number(value), currency)}</span>
      ),
    },
  ];
}

// ─── Expense Card Config ───

export function getExpenseCardConfig(t: TFunction, currency = 'EUR'): CardConfig<BudgetExpense> {
  return {
    titleField: 'description',
    descriptionField: 'notes',
    infoFields: [
      {
        key: 'amount',
        label: t('budget.expense.amount'),
        render: (value) => (
          <span className="text-xs font-medium">{formatCurrency(Number(value), currency)}</span>
        ),
      },
      {
        key: 'category',
        label: t('budget.expense.category'),
        render: (value) => (
          <Badge variant="secondary" size="sm">
            {toDisplay(value)}
          </Badge>
        ),
      },
    ],
  };
}
