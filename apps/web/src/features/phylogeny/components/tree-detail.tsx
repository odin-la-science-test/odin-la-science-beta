import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Clock, GitBranchPlus } from 'lucide-react';

import {
  Badge,
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useDeletePhyloTree, usePhyloTreeDetail, useUpdatePhyloTree } from '../hooks';
import type { PhyloTree, UpdatePhyloTreeRequest } from '../types';
import { getPhyloMethodLabelKey } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// TREE DETAIL PANEL — Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface TreeFormValues {
  name: string;
  description: string;
}

interface TreeDetailProps {
  tree: PhyloTree;
  onClose: () => void;
}

export function TreeDetailPanel({ tree: initialTree, onClose }: Readonly<TreeDetailProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deleteMutation = useDeletePhyloTree();
  const updateMutation = useUpdatePhyloTree();

  const { data: freshTree } = usePhyloTreeDetail(initialTree.id);
  const tree = freshTree ?? initialTree;

  const entityValues: TreeFormValues = {
    name: tree.name,
    description: tree.description ?? '',
  };

  const form = useForm<TreeFormValues>({ defaultValues: entityValues });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<TreeFormValues, UpdatePhyloTreeRequest>(
    {
      form,
      updateMutation,
      entityId: tree.id,
      entityValues,
    },
  );

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(tree.id);
      toast({ title: t('phylogeny.deleted') });
      onClose();
    } catch {
      // Error toast handled by useOptimisticMutation.onError (cache rollback + toast)
    }
  };

  return (
    <DetailPanelContent
      title={tree.name}
      subtitle={`${tree.nodeCount} ${t('phylogeny.nodes')}`}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        <InlineText
          label={t('phylogeny.name')}
          registration={form.register('name')}
          onFieldBlur={() => handleFieldBlur('name')}
          placeholder={t('phylogeny.namePlaceholder')}
          saveStatus={saveStatus}
        />

        <DetailRow
          label={t('phylogeny.methodLabel')}
          value={
            <Badge variant="secondary" size="sm">
              {t(getPhyloMethodLabelKey(tree.method))}
            </Badge>
          }
        />

        <InlineTextarea
          label={t('phylogeny.description')}
          registration={form.register('description')}
          onFieldBlur={() => handleFieldBlur('description')}
          placeholder={t('phylogeny.descriptionPlaceholder')}
          rows={4}
        />

        {/* Navigate to nodes */}
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={() => void navigate(`/lab/phylogeny/${tree.id}`)}
        >
          <GitBranchPlus className="h-3.5 w-3.5" />
          {t('phylogeny.viewNodes')} ({tree.nodeCount})
          <ArrowRight className="ml-auto h-3.5 w-3.5" />
        </Button>

        {/* Read-only metadata */}
        <DetailSection title={t('phylogeny.info')} icon={Clock}>
          <DetailRow label={t('phylogeny.createdAt')} value={formatDateTime(tree.createdAt)} />
          <DetailRow label={t('phylogeny.updatedAt')} value={formatDateTime(tree.updatedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
