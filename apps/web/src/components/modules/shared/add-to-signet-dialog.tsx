import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Library, Plus } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { useSignetDialogStore } from '@/stores/signet-dialog-store';

import { OverlaySeeAll } from './overlay-see-all';

// ═══════════════════════════════════════════════════════════════════════════
// ADD TO SIGNET DIALOG — Overlay to add an entity to a study collection
// Uses Radix UI Dialog for focus trap (WCAG 2.4.3)
// ═══════════════════════════════════════════════════════════════════════════

interface AddToSignetDialogProps {
  moduleId: string;
  entityId: number;
  trigger: ReactNode;
}

export function AddToSignetDialog({
  moduleId,
  entityId,
  trigger,
}: Readonly<AddToSignetDialogProps>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');

  const provider = useSignetDialogStore((s) => s.provider);
  const { data: collections = [] } = provider?.useMySignets() ?? { data: [] };
  const addItemMutation = provider?.useAddItem() ?? { mutate: () => undefined, isPending: false };
  const createMutation = provider?.useCreateSignet() ?? {
    mutate: () => undefined,
    isPending: false,
  };

  const handleAddToCollection = (collectionId: number) => {
    addItemMutation.mutate(
      { collectionId, data: { entityType: moduleId, entityId } },
      {
        onSuccess: () => {
          toast({ title: t('entityActions.addedToSignet') });
          setOpen(false);
        },
      },
    );
  };

  const handleCreateAndAdd = () => {
    if (!newName.trim()) return;
    createMutation.mutate(
      { name: newName.trim() },
      {
        onSuccess: (created: { id: number }) => {
          setNewName('');
          addItemMutation.mutate(
            { collectionId: created.id, data: { entityType: moduleId, entityId } },
            {
              onSuccess: () => {
                toast({ title: t('entityActions.addedToSignet') });
                setOpen(false);
              },
            },
          );
        },
      },
    );
  };

  const isEntityInCollection = (collectionId: number): boolean => {
    const collection = collections.find((c: { id: number }) => c.id === collectionId);
    if (!collection) return false;
    return (collection.items ?? []).some(
      (item: { entityType: string; entityId: number }) =>
        item.entityType === moduleId && item.entityId === entityId,
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* Tooltip + Dialog triggers must both nest as asChild Slots onto the same
          ref-forwarding Button. Wrapping DialogTrigger around a non-DOM
          TooltipProvider (the previous call-site shape) dropped the open handler. */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>{t('entityActions.addToSignet')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <Library className="h-4 w-4 text-muted-foreground" />
            {t('entityActions.addToSignet')}
          </DialogTitle>
        </DialogHeader>

        {/* Collection list */}
        <div className="max-h-56 overflow-y-auto">
          {collections.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {t('entityActions.createSignet')}
            </p>
          ) : (
            <div className="space-y-0.5">
              {collections.map((collection: { id: number; name: string }) => {
                const alreadyAdded = isEntityInCollection(collection.id);
                return (
                  <button
                    key={collection.id}
                    type="button"
                    onClick={() => !alreadyAdded && handleAddToCollection(collection.id)}
                    disabled={alreadyAdded || addItemMutation.isPending}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted/50 disabled:cursor-default disabled:opacity-60"
                  >
                    <span className="truncate">{collection.name}</span>
                    {alreadyAdded && (
                      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                        <Check className="h-3.5 w-3.5 text-green-500" />
                        {t('entityActions.alreadyInSignet')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Create new */}
        <div className="border-t border-border/50 pt-3">
          <div className="flex items-center gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t('entityActions.createSignet')}
              className="h-8 flex-1 text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateAndAdd();
              }}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleCreateAndAdd}
              disabled={!newName.trim() || createMutation.isPending}
              className="h-8 shrink-0 px-2"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* AgDR-LOCAL-0036 overlay front-door to the aggregate page (generic). */}
        <OverlaySeeAll entitySlug="signet" onNavigate={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
