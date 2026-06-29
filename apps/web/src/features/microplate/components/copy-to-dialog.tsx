import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';

import { wellApi } from '../api';
import { microplateKeys, useMyPlates, wellKeys } from '../hooks';
import type { Well } from '../types';

interface CopyToDialogProps {
  readonly sourcePlateId: number;
  readonly selectedWells: Well[];
  readonly onClose: () => void;
  readonly onDone: () => void;
}

export function CopyToDialog({ sourcePlateId, selectedWells, onClose, onDone }: CopyToDialogProps) {
  const { t } = useTranslation();
  const { data: plates = [] } = useMyPlates();
  const [targetPlateId, setTargetPlateId] = useState<number | null>(null);
  const qc = useQueryClient();

  const copyMutation = useMutation({
    mutationFn: async (targetId: number) => {
      const results = await Promise.allSettled(
        selectedWells.map((w) =>
          wellApi.create(targetId, {
            row: w.row,
            column: w.column,
            sampleType: w.sampleType ?? undefined,
            sampleId: w.sampleId ?? undefined,
            content: w.content ?? undefined,
            concentration: w.concentration ?? undefined,
            volume: w.volume ?? undefined,
            viability: w.viability ?? undefined,
            condition: w.condition ?? undefined,
            notes: w.notes ?? undefined,
          }),
        ),
      );
      return results;
    },
    onSuccess: (results, targetId) => {
      const success = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;
      void qc.invalidateQueries({ queryKey: wellKeys.all(targetId) });
      void qc.invalidateQueries({ queryKey: microplateKeys.all });
      if (failed > 0) {
        toast({
          title: t('microplate.selection.copyPartial', { success, failed }),
          variant: 'destructive',
        });
      } else {
        toast({ title: t('microplate.selection.copySuccess', { count: success }) });
      }
      onDone();
    },
  });

  const otherPlates = plates.filter((p) => p.id !== sourcePlateId);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('microplate.selection.copyToTitle')}</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          {t('microplate.selection.copyDesc', { count: selectedWells.length })}
        </p>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            {t('microplate.selection.targetPlate')}
          </p>
          <Select
            value={targetPlateId?.toString() ?? ''}
            onValueChange={(v) => setTargetPlateId(Number(v))}
          >
            <SelectTrigger>
              <SelectValue placeholder={t('microplate.selection.selectTarget')} />
            </SelectTrigger>
            <SelectContent>
              {otherPlates.map((p) => (
                <SelectItem key={p.id} value={p.id.toString()}>
                  {p.name}
                  <span className="ml-2 text-xs text-muted-foreground">({p.format})</span>
                </SelectItem>
              ))}
              {otherPlates.length === 0 && (
                <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                  {t('microplate.selection.noOtherPlates')}
                </div>
              )}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            {t('microplate.cancel')}
          </Button>
          <Button
            size="sm"
            onClick={() => targetPlateId && copyMutation.mutate(targetPlateId)}
            disabled={!targetPlateId || copyMutation.isPending}
            variant="accent"
          >
            {copyMutation.isPending ? t('common.loading') : t('microplate.selection.copy')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
