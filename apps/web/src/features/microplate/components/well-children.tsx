import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, X } from 'lucide-react';

import { DetailSection } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { Input } from '@/components/ui/input';

import { useAddContent, useAddResult, useDeleteContent, useDeleteResult } from '../hooks';
import type { Well, WellContent, WellResult } from '../types';

// ===============================================================
// WELL CHILDREN — the multi-element contents (with merged colours) and the
// free-form results recorded on a well. Rendered inside the well detail panel.
// ===============================================================

const DEFAULT_COLOR = '#3b82f6';

function AddButton({ disabled, onAdd }: Readonly<{ disabled: boolean; onAdd: () => void }>) {
  return (
    <Button
      size="sm"
      variant="outline"
      className="h-8 gap-1 px-2"
      disabled={disabled}
      onClick={onAdd}
    >
      <Plus className="h-3.5 w-3.5" />
    </Button>
  );
}

function RemoveButton({ label, onRemove }: Readonly<{ label: string; onRemove: () => void }>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="text-muted-foreground hover:text-destructive"
      onClick={onRemove}
    >
      <X className="h-3.5 w-3.5" />
    </button>
  );
}

function ContentRow({
  content,
  onRemove,
}: Readonly<{ content: WellContent; onRemove: () => void }>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        className="inline-block h-3 w-3 shrink-0 rounded-full border border-border/40"
        style={{ backgroundColor: content.color ?? '#e5e7eb' }}
      />
      <span className="min-w-0 flex-1 truncate">{content.label}</span>
      <span className="text-xs text-muted-foreground">{content.kind}</span>
      <RemoveButton label={t('microplate.content.remove')} onRemove={onRemove} />
    </div>
  );
}

function AddContentForm({ wellId, plateId }: Readonly<{ wellId: number; plateId: number }>) {
  const { t } = useTranslation();
  const addContent = useAddContent(plateId);
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState('sample');
  const [color, setColor] = useState(DEFAULT_COLOR);

  const handleAdd = async () => {
    if (!label.trim()) return;
    await addContent.mutateAsync({ wellId, data: { kind, label: label.trim(), color } });
    setLabel('');
  };

  return (
    <div className="flex items-center gap-1.5 pt-1">
      <input
        type="color"
        aria-label={t('microplate.content.color')}
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="h-8 w-8 shrink-0 cursor-pointer rounded border border-border/40 bg-transparent p-0.5"
      />
      <Input
        value={kind}
        onChange={(e) => setKind(e.target.value)}
        placeholder={t('microplate.content.kind')}
        className="h-8 w-24"
      />
      <Input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder={t('microplate.content.label')}
        className="h-8 flex-1"
        onKeyDown={(e) => e.key === 'Enter' && void handleAdd()}
      />
      <AddButton disabled={!label.trim() || addContent.isPending} onAdd={() => void handleAdd()} />
    </div>
  );
}

export function WellContentsSection({ well }: Readonly<{ well: Well }>) {
  const { t } = useTranslation();
  const deleteContent = useDeleteContent(well.plateId);
  return (
    <DetailSection title={t('microplate.content.title')}>
      <div className="space-y-1.5">
        {well.contents.length === 0 && (
          <p className="text-xs text-muted-foreground italic">{t('microplate.content.empty')}</p>
        )}
        {well.contents.map((c) => (
          <ContentRow
            key={c.id}
            content={c}
            onRemove={() => void deleteContent.mutateAsync({ wellId: well.id, contentId: c.id })}
          />
        ))}
        <AddContentForm wellId={well.id} plateId={well.plateId} />
      </div>
    </DetailSection>
  );
}

function ResultRow({ result, onRemove }: Readonly<{ result: WellResult; onRemove: () => void }>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="min-w-0 flex-1 truncate">{result.name}</span>
      <span className="font-medium">
        {result.value}
        {result.unit ? ` ${result.unit}` : ''}
      </span>
      <RemoveButton label={t('microplate.result.remove')} onRemove={onRemove} />
    </div>
  );
}

function AddResultForm({ wellId, plateId }: Readonly<{ wellId: number; plateId: number }>) {
  const { t } = useTranslation();
  const addResult = useAddResult(plateId);
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('');

  const handleAdd = async () => {
    if (!name.trim() || !value.trim()) return;
    await addResult.mutateAsync({
      wellId,
      data: { name: name.trim(), value: value.trim(), unit: unit.trim() || undefined },
    });
    setName('');
    setValue('');
    setUnit('');
  };

  return (
    <div className="flex items-center gap-1.5 pt-1">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t('microplate.result.name')}
        className="h-8 flex-1"
      />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('microplate.result.value')}
        className="h-8 w-20"
      />
      <Input
        value={unit}
        onChange={(e) => setUnit(e.target.value)}
        placeholder={t('microplate.result.unit')}
        className="h-8 w-16"
        onKeyDown={(e) => e.key === 'Enter' && void handleAdd()}
      />
      <AddButton
        disabled={!name.trim() || !value.trim() || addResult.isPending}
        onAdd={() => void handleAdd()}
      />
    </div>
  );
}

export function WellResultsSection({ well }: Readonly<{ well: Well }>) {
  const { t } = useTranslation();
  const deleteResult = useDeleteResult(well.plateId);
  return (
    <DetailSection title={t('microplate.result.title')}>
      <div className="space-y-1.5">
        {well.results.length === 0 && (
          <p className="text-xs text-muted-foreground italic">{t('microplate.result.empty')}</p>
        )}
        {well.results.map((r) => (
          <ResultRow
            key={r.id}
            result={r}
            onRemove={() => void deleteResult.mutateAsync({ wellId: well.id, resultId: r.id })}
          />
        ))}
        <AddResultForm wellId={well.id} plateId={well.plateId} />
      </div>
    </DetailSection>
  );
}
