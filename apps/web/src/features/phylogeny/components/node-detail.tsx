import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock, Trash2 } from 'lucide-react';

import { DetailPanelContent, DetailRow, DetailSection } from '@/components/modules/shared';
import { InlineText } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeleteNode, useUpdateNode } from '../hooks';
import type { PhyloNode, UpdatePhyloNodeRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// NODE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface NodeFormValues {
  label: string;
}

interface NodeDetailProps {
  node: PhyloNode;
  onClose: () => void;
}

export function NodeDetailPanel({ node, onClose }: Readonly<NodeDetailProps>) {
  const { t } = useTranslation();
  const treeId = node.treeId;
  const deleteMutation = useDeleteNode(treeId);
  const updateMutation = useUpdateNode(treeId);

  const adaptedMutation = {
    ...updateMutation,
    mutateAsync: ({ id, data }: { id: number; data: UpdatePhyloNodeRequest }) =>
      updateMutation.mutateAsync({ nodeId: id, data }),
  };

  const entityValues: NodeFormValues = {
    label: node.label ?? '',
  };

  const form = useForm<NodeFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<NodeFormValues, UpdatePhyloNodeRequest>(
    {
      form,
      updateMutation: adaptedMutation,
      entityId: node.id,
      entityValues,
    },
  );

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(node.id);
      toast({ title: t('phylogeny.node.deleted') });
      onClose();
    } catch {
      // Error toast handled by useOptimisticMutation.onError (cache rollback + toast)
    }
  };

  return (
    <DetailPanelContent
      title={node.label ?? t('phylogeny.node.unlabeled')}
      subtitle={
        node.branchLength != null
          ? `${t('phylogeny.node.branchLength')}: ${node.branchLength.toFixed(4)}`
          : undefined
      }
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
          label={t('phylogeny.node.label')}
          registration={form.register('label')}
          onFieldBlur={() => handleFieldBlur('label')}
          placeholder={t('phylogeny.node.labelPlaceholder')}
          saveStatus={saveStatus}
        />

        <DetailSection title={t('phylogeny.node.properties')} icon={Clock}>
          <DetailRow
            label={t('phylogeny.node.branchLength')}
            value={node.branchLength != null ? node.branchLength.toFixed(4) : '—'}
          />
          <DetailRow label={t('phylogeny.node.children')} value={String(node.childCount)} />
          <DetailRow
            label={t('phylogeny.node.linkedModule')}
            value={node.linkedSpeciesModule ?? '—'}
          />
          <DetailRow label={t('phylogeny.createdAt')} value={formatDateTime(node.createdAt)} />
          <DetailRow label={t('phylogeny.updatedAt')} value={formatDateTime(node.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
