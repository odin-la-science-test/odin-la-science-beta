import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks';

import { useApplyContent } from '../hooks';

// ===============================================================
// CONTENT FILL DIALOG — apply one element (with colour) to a whole selection of
// wells at once. Empty positions are created on the backend. The grid then
// blends the colours of every element present in each well.
// ===============================================================

interface ContentFillDialogProps {
  readonly plateId: number;
  readonly positions: { row: string; column: number }[];
  readonly onClose: () => void;
  readonly onDone: () => void;
}

const DEFAULT_COLOR = '#3b82f6';

interface FillState {
  kind: string;
  label: string;
  color: string;
  concentration: string;
  volume: string;
}

function FillFields({
  state,
  set,
}: Readonly<{ state: FillState; set: (patch: Partial<FillState>) => void }>) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={t('microplate.content.color')}
          value={state.color}
          onChange={(e) => set({ color: e.target.value })}
          className="h-9 w-9 shrink-0 cursor-pointer rounded border border-border/40 bg-transparent p-0.5"
        />
        <Input
          value={state.label}
          onChange={(e) => set({ label: e.target.value })}
          placeholder={t('microplate.content.label')}
          autoFocus
        />
      </div>
      <Input
        value={state.kind}
        onChange={(e) => set({ kind: e.target.value })}
        placeholder={t('microplate.content.kind')}
      />
      <div className="grid grid-cols-2 gap-2">
        <Input
          value={state.concentration}
          onChange={(e) => set({ concentration: e.target.value })}
          placeholder={t('microplate.well.concentration')}
          type="number"
        />
        <Input
          value={state.volume}
          onChange={(e) => set({ volume: e.target.value })}
          placeholder={`${t('microplate.well.volume')} (µL)`}
          type="number"
        />
      </div>
    </div>
  );
}

function FillFooter({
  onClose,
  onApply,
  disabled,
  pending,
}: Readonly<{ onClose: () => void; onApply: () => void; disabled: boolean; pending: boolean }>) {
  const { t } = useTranslation();
  return (
    <DialogFooter>
      <Button variant="outline" size="sm" onClick={onClose}>
        {t('microplate.cancel')}
      </Button>
      <Button size="sm" variant="accent" disabled={disabled} onClick={onApply}>
        {pending ? t('common.loading') : t('microplate.content.apply')}
      </Button>
    </DialogFooter>
  );
}

export function ContentFillDialog({ plateId, positions, onClose, onDone }: ContentFillDialogProps) {
  const { t } = useTranslation();
  const applyContent = useApplyContent(plateId);
  const [state, setState] = useState<FillState>({
    kind: 'sample',
    label: '',
    color: DEFAULT_COLOR,
    concentration: '',
    volume: '',
  });
  const set = (patch: Partial<FillState>) => setState((s) => ({ ...s, ...patch }));

  const handleApply = async () => {
    if (!state.label.trim()) return;
    try {
      await applyContent.mutateAsync({
        positions,
        content: {
          kind: state.kind.trim() || 'sample',
          label: state.label.trim(),
          color: state.color,
          concentration: state.concentration ? Number.parseFloat(state.concentration) : undefined,
          volume: state.volume ? Number.parseFloat(state.volume) : undefined,
        },
      });
      toast({ title: t('microplate.content.applied', { count: positions.length }) });
      onDone();
    } catch {
      toast({ title: t('microplate.content.applyError'), variant: 'destructive' });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('microplate.content.fillTitle')}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {t('microplate.content.fillDesc', { count: positions.length })}
        </p>
        <FillFields state={state} set={set} />
        <FillFooter
          onClose={onClose}
          onApply={() => void handleApply()}
          disabled={!state.label.trim() || applyContent.isPending}
          pending={applyContent.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
