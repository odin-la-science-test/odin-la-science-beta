import { useTranslation } from 'react-i18next';
import { Clock, Package, Trash2 } from 'lucide-react';

import {
  DetailPanelContent,
  DetailRow,
  DetailSection,
  ModuleLink,
} from '@/components/modules/shared';
import { Badge } from '@/components/modules/shared/badge';
import { Button } from '@/components/ui';
import { toast } from '@/hooks/use-toast';
import { formatDateTime } from '@/lib/format';
import { registry } from '@/lib/module-registry/registry';

import { useRemoveItem } from '../hooks';
import type { SignetItem } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET ITEM DETAIL — quick-peek inspector for a single bookmarked reference
// in the signet drill-down page (#169). A signet item is a morph ref
// (entityType + entityId); resolve its module for a human label + a deep link,
// and offer removal.
// ═══════════════════════════════════════════════════════════════════════════

interface SignetItemDetailPanelProps {
  item: SignetItem;
  onClose: () => void;
}

export function SignetItemDetailPanel({ item, onClose }: Readonly<SignetItemDetailPanelProps>) {
  const { t } = useTranslation();
  const removeMutation = useRemoveItem();
  const mod = registry.getByEntitySlug(item.entityType);
  const typeLabel = mod ? t(mod.translationKey) : item.entityType;

  const handleRemove = () => {
    removeMutation.mutate(
      { collectionId: item.signetId, itemId: item.id },
      {
        onSuccess: () => {
          toast({ title: t('signets.itemRemoved') });
          onClose();
        },
      },
    );
  };

  return (
    <DetailPanelContent
      title={`#${item.entityId}`}
      subtitle={typeLabel}
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={handleRemove}
          disabled={removeMutation.isPending}
          aria-label={t('common.delete')}
          className="h-7 gap-1.5 text-xs text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      }
    >
      <div className="space-y-6">
        <DetailSection title={t('signets.items')} icon={Package}>
          <DetailRow
            label={t('signets.itemType')}
            value={
              <Badge variant="secondary" size="sm">
                {typeLabel}
              </Badge>
            }
          />
          <DetailRow
            label={t('signets.itemRef')}
            value={
              mod?.route?.path ? (
                <ModuleLink to={`/${mod.route.path}`} entityId={item.entityId}>
                  #{item.entityId}
                </ModuleLink>
              ) : (
                `#${item.entityId}`
              )
            }
          />
        </DetailSection>

        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow label={t('signets.addedAt')} value={formatDateTime(item.addedAt)} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
