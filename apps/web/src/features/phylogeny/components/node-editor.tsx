import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';

import { getApiErrorDetail } from '@/api/errors';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input } from '@/components/ui';
import { toast } from '@/hooks';
import { useDraftForm } from '@/hooks/use-draft-form';

import { useCreateNode } from '../hooks';
import { type PhyloNodeFormData, phyloNodeFormSchema } from '../schema';
import type { PhyloNode } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NODE EDITOR - Create a phylogenetic node
// ═══════════════════════════════════════════════════════════════════════════

interface NodeEditorProps {
  readonly onSaved: (node: PhyloNode) => void;
  readonly onCancel: () => void;
  readonly moduleKey: string;
  readonly parentId: number;
  readonly isRoot?: boolean;
}

export function NodeEditor({
  onSaved,
  onCancel,
  moduleKey,
  parentId,
  isRoot = false,
}: Readonly<NodeEditorProps>) {
  const { t } = useTranslation();

  const { form, clearDraft } = useDraftForm<PhyloNodeFormData>({
    moduleKey,
    schema: phyloNodeFormSchema,
    defaults: {
      label: '',
      parentNodeId: null,
      branchLength: null,
      linkedSpeciesModule: '',
      linkedSpeciesId: null,
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;
  const createNode = useCreateNode(parentId);
  const isPending = createNode.isPending;

  const onSubmit = async (data: PhyloNodeFormData) => {
    try {
      const payload = {
        label: data.label || undefined,
        parentNodeId: data.parentNodeId ?? undefined,
        branchLength: data.branchLength ?? undefined,
        linkedSpeciesModule: data.linkedSpeciesModule || undefined,
        linkedSpeciesId: data.linkedSpeciesId ?? undefined,
      };

      const result = await createNode.mutateAsync(payload);
      clearDraft();
      onSaved(result);
      toast({ title: t('phylogeny.node.created') });
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('phylogeny.node.saveError'),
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
        {isRoot && (
          <p className="text-xs text-muted-foreground">{t('phylogeny.node.rootNodeHint')}</p>
        )}
        <SidebarFormField
          label={t('phylogeny.node.label')}
          error={errors.label?.message ? t(errors.label.message) : undefined}
        >
          <Input
            {...register('label')}
            placeholder={t('phylogeny.node.labelPlaceholder')}
            className="text-base font-semibold"
            autoFocus
          />
        </SidebarFormField>

        <SidebarFormField label={t('phylogeny.node.branchLength')}>
          <Input
            type="number"
            step="0.0001"
            {...register('branchLength', { valueAsNumber: true })}
            placeholder="0.0000"
            className="font-mono"
          />
        </SidebarFormField>

        {!isRoot && (
          <SidebarFormField label={t('phylogeny.node.parentNodeId')}>
            <Input
              type="number"
              {...register('parentNodeId', { valueAsNumber: true })}
              placeholder={t('phylogeny.node.parentNodePlaceholder')}
            />
          </SidebarFormField>
        )}

        <SidebarFormField label={t('phylogeny.node.linkedModule')}>
          <Input
            {...register('linkedSpeciesModule')}
            placeholder={t('phylogeny.node.linkedModulePlaceholder')}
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
          {isPending ? t('common.loading') : t('phylogeny.node.create')}
        </Button>
      </SidebarFormActions>
    </motion.div>
  );
}
