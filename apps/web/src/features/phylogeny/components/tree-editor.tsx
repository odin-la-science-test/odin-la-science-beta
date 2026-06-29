import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { PhyloTreeDtoDrawingMode, PhyloTreeDtoMethod } from '@/api/generated/schemas';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input, Textarea, ToggleGroup } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreatePhyloTree } from '../hooks';
import { type PhyloTreeFormData, phyloTreeFormSchema } from '../schema';
import type { PhyloDrawingMode, PhyloMethod, PhyloTree } from '../types';
import { getPhyloDrawingModeLabelKey, getPhyloMethodLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// TREE EDITOR - Create a phylogenetic tree
// ═══════════════════════════════════════════════════════════════════════════

interface TreeEditorProps {
  onSaved: (tree: PhyloTree) => void;
  onCancel: () => void;
  moduleKey: string;
}

const METHOD_OPTIONS: PhyloMethod[] = Object.values(PhyloTreeDtoMethod);
const DRAWING_MODE_OPTIONS: PhyloDrawingMode[] = Object.values(PhyloTreeDtoDrawingMode);

export function TreeEditor({ onSaved, onCancel, moduleKey }: Readonly<TreeEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<PhyloTreeFormData>({
    moduleKey,
    schema: phyloTreeFormSchema,
    defaults: { name: '', method: 'NJ', drawingMode: 'CONVENTIONAL', description: '' },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form;
  const createTree = useCreatePhyloTree();
  const isPending = createTree.isPending;
  const currentMethod = watch('method');
  const currentDrawingMode = watch('drawingMode');

  const methodOptions = METHOD_OPTIONS.map((method) => ({
    value: method,
    label: t(getPhyloMethodLabelKey(method)),
  }));

  const drawingModeOptions = DRAWING_MODE_OPTIONS.map((mode) => ({
    value: mode,
    label: t(getPhyloDrawingModeLabelKey(mode)),
  }));

  const onSubmit = async (data: PhyloTreeFormData) => {
    try {
      const result = await createTree.mutateAsync(data);
      clearDraft();
      onSaved(result);
      toast({ title: t('phylogeny.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('phylogeny.saveError'),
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
          label={t('phylogeny.name')}
          error={errors.name?.message ? t(errors.name.message) : undefined}
        >
          <Input
            {...register('name')}
            placeholder={t('phylogeny.namePlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField
          label={t('phylogeny.methodLabel')}
          error={errors.method?.message ? t(errors.method.message) : undefined}
        >
          <ToggleGroup
            options={methodOptions}
            value={currentMethod}
            onChange={(val) => setValue('method', val)}
            size="sm"
            aria-label={t('phylogeny.methodLabel')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('phylogeny.drawingModeLabel')}>
          <ToggleGroup
            options={drawingModeOptions}
            value={currentDrawingMode}
            onChange={(val) => setValue('drawingMode', val)}
            size="sm"
            aria-label={t('phylogeny.drawingModeLabel')}
          />
        </SidebarFormField>

        <SidebarFormField label={t('phylogeny.description')}>
          <Textarea
            {...register('description')}
            placeholder={t('phylogeny.descriptionPlaceholder')}
            rows={4}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button variant="outline" size="sm" onClick={handleCancel} disabled={isPending}>
          {t('phylogeny.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={(e) => void handleSubmit(onSubmit)(e)}
          disabled={isPending}
          variant="accent"
        >
          {isPending ? t('common.loading') : t('phylogeny.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
