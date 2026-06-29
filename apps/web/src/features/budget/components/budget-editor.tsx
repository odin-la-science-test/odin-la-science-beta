import { useFieldArray } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import {
  LabelSelect,
  SidebarFormActions,
  SidebarFormBody,
  SidebarFormField,
} from '@/components/modules/shared';
import { Button, IconButtonWithTooltip, Input, Textarea } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateBudget } from '../hooks';
import { type BudgetFormData, budgetFormSchema } from '../schema';
import type { Budget } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// BUDGET EDITOR - Create a budget
// ═══════════════════════════════════════════════════════════════════════════

interface BudgetEditorProps {
  onSaved: (budget: Budget) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function BudgetEditor({ onSaved, onCancel, moduleKey }: Readonly<BudgetEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<BudgetFormData>({
    moduleKey,
    schema: budgetFormSchema,
    defaults: {
      name: '',
      totalAmount: 0,
      currency: 'EUR',
      period: '',
      description: '',
      categoryBudgetCaps: [],
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = form;
  const {
    fields: capFields,
    append: appendCap,
    remove: removeCap,
  } = useFieldArray({ control, name: 'categoryBudgetCaps' });
  const createBudget = useCreateBudget();
  const isPending = createBudget.isPending;

  const onSubmit = async (data: BudgetFormData) => {
    try {
      // Serialize the structured rows to the backend Record<string, number>.
      // Skip blank rows (no category); a later row with the same category wins
      // (deterministic). Empty result → undefined (no caps), not an empty object.
      const caps: Record<string, number> = {};
      for (const row of data.categoryBudgetCaps) {
        const category = row.category.trim();
        if (category) caps[category] = row.amount;
      }
      const parsedCaps = Object.keys(caps).length > 0 ? caps : undefined;
      const result = await createBudget.mutateAsync({
        ...data,
        period: data.period || undefined,
        description: data.description || undefined,
        linkedProjectId: data.linkedProjectId,
        categoryBudgetCaps: parsedCaps,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('budget.created') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('budget.saveError'), variant: 'destructive' });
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
          label={t('budget.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('budget.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('budget.totalAmount')}
          error={errors.totalAmount?.message ? t(errors.totalAmount.message) : undefined}
        >
          <Input
            {...register('totalAmount', { valueAsNumber: true })}
            type="number"
            min={0}
            step={0.01}
            placeholder="0.00"
          />
        </SidebarFormField>

        <SidebarFormField label={t('budget.currency')}>
          <Input {...register('currency')} placeholder="EUR" />
        </SidebarFormField>

        <SidebarFormField label={t('budget.period')}>
          <LabelSelect
            module="budget"
            category="PERIOD"
            value={watch('period') || null}
            onChange={(v) => setValue('period', v)}
          />
        </SidebarFormField>

        <SidebarFormField label={t('budget.descriptionLabel')}>
          <Textarea
            {...register('description')}
            placeholder={t('budget.descriptionPlaceholder')}
            rows={3}
          />
        </SidebarFormField>

        {/* AgDR-0241 pattern 2: structured per-category cap editor (add-row), not a
            raw-JSON textarea. Each row is a category + an amount; blank rows are
            dropped on submit. The hint explains where the caps are used. */}
        <SidebarFormField label={t('budget.categoryBudgetCaps')}>
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground/70">{t('budget.categoryBudgetCapsHint')}</p>
            {capFields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <Input
                  {...register(`categoryBudgetCaps.${index}.category`)}
                  placeholder={t('budget.capCategoryPlaceholder')}
                  className="flex-1"
                  aria-label={t('budget.capCategoryPlaceholder')}
                />
                <Input
                  {...register(`categoryBudgetCaps.${index}.amount`, { valueAsNumber: true })}
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder="0.00"
                  className="w-28"
                  aria-label={t('budget.capAmountPlaceholder')}
                />
                <IconButtonWithTooltip
                  icon={<Trash2 className="h-4 w-4" />}
                  tooltip={t('budget.capRemove')}
                  onClick={() => removeCap(index)}
                  className="mt-0.5 shrink-0"
                />
              </div>
            ))}
            {errors.categoryBudgetCaps?.root?.message && (
              <p className="text-xs text-destructive">
                {t(errors.categoryBudgetCaps.root.message)}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => appendCap({ category: '', amount: 0 })}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('budget.capAddRow')}
            </Button>
          </div>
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
          {isPending ? t('common.loading') : t('budget.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
