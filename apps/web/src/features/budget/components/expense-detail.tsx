import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatCurrency, formatDateTime } from '@/lib/format';

import { useDeleteExpense, useUpdateExpense } from '../hooks';
import type { BudgetExpense, UpdateBudgetExpenseRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// EXPENSE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface ExpenseFormValues {
  description: string;
  notes: string;
}

interface ExpenseDetailProps {
  expense: BudgetExpense;
  onClose: () => void;
}

export function ExpenseDetailPanel({ expense, onClose }: Readonly<ExpenseDetailProps>) {
  const { t } = useTranslation();
  const budgetId = expense.budgetId;
  const deleteMutation = useDeleteExpense(budgetId);
  const updateMutation = useUpdateExpense(budgetId);

  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdateBudgetExpenseRequest }) =>
      updateMutation.mutateAsync({ expenseId: id, data }),
  };

  const entityValues: ExpenseFormValues = {
    description: expense.description,
    notes: expense.notes ?? '',
  };

  const form = useForm<ExpenseFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    ExpenseFormValues,
    UpdateBudgetExpenseRequest
  >({
    form,
    updateMutation: adaptedMutation,
    entityId: expense.id,
    entityValues,
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(expense.id);
    toast({ title: t('budget.expense.deleted') });
    onClose();
  };

  return (
    <DetailPanelContent
      title={expense.description}
      subtitle={formatCurrency(expense.amount)}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('budget.expense.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('budget.expense.descriptionPlaceholder')}
          saveStatus={saveStatus}
        />

        <InlineTextarea
          label={t('budget.expense.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('budget.expense.notesPlaceholder')}
          rows={4}
        />

        {/* Category badge */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{t('budget.expense.category')}:</span>
          <Badge variant="secondary" size="sm">
            {expense.category}
          </Badge>
        </div>

        {/* Read-only metadata */}
        <DetailSection title={t('budget.info')} icon={Clock}>
          <DetailRow label={t('budget.expense.amount')} value={formatCurrency(expense.amount)} />
          <DetailRow
            label={t('budget.expense.date')}
            value={new Date(expense.date).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}
          />
          {expense.linkedItemId && (
            <DetailRow label={t('budget.expense.linkedItem')} value={`#${expense.linkedItemId}`} />
          )}
          <DetailRow label={t('budget.createdAt')} value={formatDateTime(expense.createdAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
