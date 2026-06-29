import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { formatCurrency } from '@/lib/format';

import { useBudgetExpenses } from '../hooks';
import type { Budget } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET CHART - Recharts bar chart: spending by category vs caps
// ═══════════════════════════════════════════════════════════════════════════

interface BudgetChartProps {
  budget: Budget;
}

interface CategoryData {
  category: string;
  spent: number;
  cap: number | null;
  fill: string;
}

/** Chart axes/tooltips show whole-unit amounts (no fraction digits). */
function formatAmount(amount: number, currency: string): string {
  return formatCurrency(amount, currency, 0);
}

interface CustomBarProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: CategoryData;
}

function CustomSpentBar({ x, y, width = 0, height = 0, payload }: Readonly<CustomBarProps>) {
  return (
    <rect
      x={x}
      y={y}
      width={Math.max(0, width)}
      height={Math.max(0, height)}
      fill={payload?.fill ?? 'hsl(var(--module-accent, 160 65% 45%))'}
      rx={3}
      ry={3}
    />
  );
}

export function BudgetChart({ budget }: Readonly<BudgetChartProps>) {
  const { t } = useTranslation();
  const { data: expenses = [], isLoading } = useBudgetExpenses(budget.id);

  if (isLoading || !expenses.length) return null;

  // Aggregate spending by category
  const spentByCategory: Record<string, number> = {};
  for (const exp of expenses) {
    spentByCategory[exp.category] = (spentByCategory[exp.category] ?? 0) + exp.amount;
  }

  // Merge with caps
  const allCategories = new Set([
    ...Object.keys(spentByCategory),
    ...Object.keys(budget.categoryBudgetCaps ?? {}),
  ]);

  const data: CategoryData[] = [...allCategories].map((cat) => {
    const spent = spentByCategory[cat] ?? 0;
    const cap = budget.categoryBudgetCaps?.[cat] ?? null;
    const overCap = cap != null && spent > cap;
    return {
      category: cat,
      spent,
      cap,
      fill: overCap ? 'hsl(0 84% 60%)' : 'hsl(var(--module-accent, 160 65% 45%))',
    };
  });

  data.sort((a, b) => b.spent - a.spent);
  const hasCaps = data.some((d) => d.cap != null);

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{t('budget.chartTitle')}</p>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.4)" />
          <XAxis dataKey="category" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <YAxis
            tick={{ fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => formatAmount(v, budget.currency)}
            width={60}
          />
          <Tooltip
            formatter={(value, name) => [
              typeof value === 'number' ? formatAmount(value, budget.currency) : String(value),
              name === 'spent' ? t('budget.totalSpent') : t('budget.cap'),
            ]}
            contentStyle={{ fontSize: 11 }}
          />
          <Bar dataKey="spent" name="spent" radius={[3, 3, 0, 0]} shape={<CustomSpentBar />} />
          {hasCaps && (
            <Bar
              dataKey="cap"
              name="cap"
              fill="hsl(var(--border))"
              radius={[3, 3, 0, 0]}
              opacity={0.4}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
