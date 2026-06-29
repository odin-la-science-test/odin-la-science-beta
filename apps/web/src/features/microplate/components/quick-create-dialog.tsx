import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LabelSelect } from '@/components/modules/shared';
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
} from '@/components/ui';
import { toast } from '@/hooks';

import { useCreateWell } from '../hooks';

interface QuickCreateDialogProps {
  readonly plateId: number;
  readonly row: string;
  readonly col: number;
  readonly onClose: () => void;
}

export function QuickCreateDialog({ plateId, row, col, onClose }: QuickCreateDialogProps) {
  const { t } = useTranslation();
  const createWell = useCreateWell(plateId);
  const [sampleType, setSampleType] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [sampleId, setSampleId] = useState('');

  const handleCreate = async () => {
    try {
      await createWell.mutateAsync({
        row,
        column: col,
        sampleType: sampleType ?? undefined,
        content: content || undefined,
        sampleId: sampleId || undefined,
      });
      toast({ title: t('microplate.well.created') });
      onClose();
    } catch {
      toast({ title: t('microplate.well.saveError'), variant: 'destructive' });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {t('microplate.well.addWell')} — {row}
            {col}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              {t('microplate.well.sampleType')}
            </p>
            <LabelSelect
              module="microplate"
              category="SAMPLE_TYPE"
              value={sampleType}
              onChange={setSampleType}
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              {t('microplate.well.sampleId')}
            </p>
            <Input
              value={sampleId}
              onChange={(e) => setSampleId(e.target.value)}
              placeholder={t('microplate.well.sampleIdPlaceholder')}
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              {t('microplate.well.content')}
            </p>
            <Input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t('microplate.well.contentPlaceholder')}
              autoFocus
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            {t('microplate.cancel')}
          </Button>
          <Button
            size="sm"
            onClick={() => void handleCreate()}
            disabled={createWell.isPending}
            variant="accent"
          >
            {createWell.isPending ? t('common.loading') : t('microplate.well.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
