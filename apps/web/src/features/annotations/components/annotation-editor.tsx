import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateAnnotation } from '../hooks';
import { type AnnotationFormData, annotationFormSchema } from '../schema';
import type { Annotation } from '../types';
import {
  ANNOTATION_COLORS,
  getAnnotationColorDotClass,
  getAnnotationColorLabelKey,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATION EDITOR - Create an annotation
// Uses useDraftForm for RHF + Zod validation + auto-draft persistence
// ═══════════════════════════════════════════════════════════════════════════

interface AnnotationEditorProps {
  onSaved: (annotation: Annotation) => void;
  onCancel: () => void;
  moduleKey: string;
}

export function AnnotationEditor({
  onSaved,
  onCancel,
  moduleKey,
}: Readonly<AnnotationEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<AnnotationFormData>({
    moduleKey,
    schema: annotationFormSchema,
    defaults: { content: '', entityType: '', entityId: 0, color: 'YELLOW' },
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = form;

  const createAnnotation = useCreateAnnotation();
  const isPending = createAnnotation.isPending;

  const onSubmit = async (data: AnnotationFormData) => {
    try {
      const result = await createAnnotation.mutateAsync({
        // Form entityType is a free `string`; the contract narrows it to a closed
        // union. Module providers supply valid values (backend re-validates).
        entityType: data.entityType,
        entityId: data.entityId,
        content: data.content,
        color: data.color,
      });
      clearDraft();
      onSaved(result);
      toast({ title: t('annotations.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('annotations.saveError'),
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
      animate={{ opacity: 1 }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SidebarFormBody>
        {/* Content */}
        <SidebarFormField
          label={t('annotations.content')}
          error={errors.content?.message ? t(errors.content.message) : undefined}
        >
          <Textarea
            {...register('content')}
            placeholder={t('annotations.contentPlaceholder')}
            rows={5}
            autoFocus
          />
        </SidebarFormField>

        {/* Entity Type + Entity ID row */}
        <div className="grid grid-cols-2 gap-3">
          <SidebarFormField
            label={t('annotations.entityType')}
            error={errors.entityType?.message ? t(errors.entityType.message) : undefined}
          >
            <Input
              {...register('entityType')}
              placeholder={t('annotations.entityTypePlaceholder')}
            />
          </SidebarFormField>
          <SidebarFormField
            label={t('annotations.entityId')}
            error={errors.entityId?.message ? t(errors.entityId.message) : undefined}
          >
            <Input
              {...register('entityId', { valueAsNumber: true })}
              type="number"
              placeholder="ID"
            />
          </SidebarFormField>
        </div>

        {/* Color */}
        <SidebarFormField label={t('annotations.color.label')}>
          <Controller
            name="color"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  {/* Map the selected enum to its localized label so the collapsed
                      trigger shows 'Jaune' not 'YELLOW': the items' children are a dot
                      + text (not a plain string), so Base UI's Select.Value needs the
                      value→label function to format the selection (#463). */}
                  <SelectValue>
                    {(value) =>
                      value
                        ? t(getAnnotationColorLabelKey(value as (typeof ANNOTATION_COLORS)[number]))
                        : null
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ANNOTATION_COLORS.map((color) => (
                    <SelectItem key={color} value={color}>
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${getAnnotationColorDotClass(color)}`}
                        />
                        {t(getAnnotationColorLabelKey(color))}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>
      </SidebarFormBody>

      {/* Actions */}
      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('common.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
