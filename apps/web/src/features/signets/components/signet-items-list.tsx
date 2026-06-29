import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';

import { Badge, ModuleLink } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { toast } from '@/hooks';
import { registry } from '@/lib/module-registry/registry';
import { cn } from '@/lib/utils';

import { useRemoveItem } from '../hooks';
import type { Signet } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET ITEMS LIST - Displays items in a signet
// ═══════════════════════════════════════════════════════════════════════════

interface SignetItemsListProps {
  collection: Signet;
}

export function SignetItemsList({ collection }: Readonly<SignetItemsListProps>) {
  const { t } = useTranslation();
  const removeItemMutation = useRemoveItem();

  const handleRemoveItem = (itemId: number) => {
    removeItemMutation.mutate(
      { collectionId: collection.id, itemId },
      {
        onSuccess: () => {
          toast({ title: t('signets.itemRemoved') });
        },
      },
    );
  };

  const items = collection.items ?? [];

  if (items.length === 0) {
    return (
      <div className="py-4 text-center text-sm text-muted-foreground">{t('signets.noItems')}</div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item) => {
        // Resolve the morph-map slug → its module so we can show a human-readable
        // type label and a navigable link to the target entity (#291). Falls back
        // to the raw slug if the entityType doesn't resolve (defensive).
        const mod = registry.getByEntitySlug(item.entityType);
        return (
          <div
            key={item.id}
            className={cn(
              'flex items-center justify-between gap-3 p-3',
              'rounded-lg border border-border/40 bg-card',
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Badge variant="secondary" size="sm">
                {mod ? t(mod.translationKey) : item.entityType}
              </Badge>
              {mod?.route?.path ? (
                <ModuleLink
                  to={`/${mod.route.path}`}
                  entityId={item.entityId}
                  className="truncate text-sm"
                >
                  #{item.entityId}
                </ModuleLink>
              ) : (
                <span className="text-sm text-muted-foreground">#{item.entityId}</span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {new Date(item.addedAt).toLocaleDateString(undefined, {
                  day: '2-digit',
                  month: 'short',
                })}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveItem(item.id)}
                disabled={removeItemMutation.isPending}
                className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
