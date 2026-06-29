import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Clock, Trash2, Wallet } from 'lucide-react';

import { Badge, DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatCurrency, formatDateTime } from '@/lib/format';

import { useBudgetDetail, useDeleteBudget, useUpdateBudget } from '../hooks';
import type { Budget, UpdateBudgetRequest } from '../types';
import { BudgetChart } from './budget-chart';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET DETAIL PANEL — Inline editable, progress bar, drill-down to expenses
// ═══════════════════════════════════════════════════════════════════════════

interface BudgetFormValues {
  name: string;
  description: string;
}

interface BudgetDetailProps {
  budget: Budget;
  onClose: () => void;
}

export function BudgetDetailPanel({ budget: initialBudget, onClose }: Readonly<BudgetDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deleteMutation = useDeleteBudget();
  const updateMutation = useUpdateBudget();

  const { data: freshBudget } = useBudgetDetail(initialBudget.id);
  const budget = freshBudget ?? initialBudget;

  const entityValues: BudgetFormValues = {
    name: budget.name,
    description: budget.description ?? '',
  };

  const form = useForm<BudgetFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<BudgetFormValues, UpdateBudgetRequest>({
    form,
    updateMutation,
    entityId: budget.id,
    entityValues,
  });

  const totalAmount = budget.totalAmount ?? 0;
  const totalSpent = budget.totalSpent ?? 0;
  const remainingAmount = budget.remainingAmount ?? 0;

  const percentUsed =
    totalAmount > 0 ? Math.min(100, Math.round((totalSpent / totalAmount) * 100)) : 0;

  let barColor = 'bg-success';
  if (percentUsed > 80) barColor = 'bg-destructive';
  else if (percentUsed > 50) barColor = 'bg-warning';

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(budget.id);
    toast({ title: t('budget.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={budget.name}
      subtitle={`${formatCurrency(totalSpent, budget.currency)} / ${formatCurrency(totalAmount, budget.currency)}`}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleDelete()}
          disabled={deleteMutation.isPending}
          className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('budget.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('budget.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('budget.descriptionLabel')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('budget.descriptionPlaceholder')}
          rows={3}
        />

        {/* Progress bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('budget.utilization')}</span>
            <span>{percentUsed}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted/40">
            <div
              className={`h-full rounded-full transition-all ${barColor}`}
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {t('budget.totalSpent')}: {formatCurrency(totalSpent, budget.currency)}
            </span>
            <span>
              {t('budget.remainingAmount')}: {formatCurrency(remainingAmount, budget.currency)}
            </span>
          </div>
        </div>

        {/* Period badge */}
        {budget.period && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{t('budget.period')}:</span>
            <Badge variant="secondary" size="sm">
              {budget.period}
            </Badge>
          </div>
        )}

        <BudgetChart budget={budget} />

        {/* Navigate to expenses */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/budget/${budget.id}`)}
        >
          <Wallet className="h-3.5 w-3.5" />
          {t('budget.viewExpenses')} ({budget.expenseCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Read-only metadata */}
        <DetailSection title={t('budget.info')} icon={Clock}>
          <DetailRow label={t('budget.createdAt')} value={formatDateTime(budget.createdAt)} />
          <DetailRow label={t('budget.updatedAt')} value={formatDateTime(budget.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
