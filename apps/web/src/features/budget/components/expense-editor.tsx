import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateExpense } from '../hooks';
import { type ExpenseFormData, expenseFormSchema } from '../schema';
import type { BudgetExpense } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// EXPENSE EDITOR - Create a budget expense
// ═══════════════════════════════════════════════════════════════════════════

interface ExpenseEditorProps {
  onSaved: (expense: BudgetExpense) => void;
  onCancel: () => void;
  moduleKey: string;
  parentId: number;
}

export function ExpenseEditor({
  onSaved,
  onCancel,
  moduleKey,
  parentId,
}: Readonly<ExpenseEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<ExpenseFormData>({
    moduleKey,
    schema: expenseFormSchema,
    defaults: {
      amount: 0,
      category: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      notes: '',
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = form;
  const createExpense = useCreateExpense(parentId);
  const isPending = createExpense.isPending;

  const onSubmit = async (data: ExpenseFormData) => {
    try {
      const result = await createExpense.mutateAsync({
        ...data,
        linkedItemId: data.linkedItemId ?? undefined,
        notes: data.notes || undefined,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('budget.expense.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('budget.expense.saveError'),
        variant: 'destructive',
      });
    }
  };

  const handleCancel = () => {
    clearDraft();
    onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        <SidebarFormField
          label={t('budget.expense.description')}
          error={errors.description?.message ? t(errors.description.message) : undefined}
        >
          <Input
            {...register('description')}
            placeholder={t('budget.expense.descriptionPlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('budget.expense.amount')}
          error={errors.amount?.message ? t(errors.amount.message) : undefined}
        >
          <Input
            {...register('amount', { valueAsNumber: true })}
            type="number"
            min={0}
            step={0.01}
            placeholder="0.00"
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('budget.expense.category')}
          error={errors.category?.message ? t(errors.category.message) : undefined}
        >
          <LabelSelect
            module="budget"
            category="EXPENSE_CATEGORY"
            value={watch('category') || null}
            onChange={(v) => setValue('category', v)}
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('budget.expense.date')}
          error={errors.date?.message ? t(errors.date.message) : undefined}
        >
          <Input type="date" {...register('date')} />
        </SidebarFormField>

        <SidebarFormField label={t('budget.expense.notes')}>
          <Textarea
            {...register('notes')}
            placeholder={t('budget.expense.notesPlaceholder')}
            rows={3}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('budget.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('budget.expense.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
