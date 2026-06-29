import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';

import {
  DeleteButton,
  DetailPanelContent,
  DetailRow,
  DetailSection,
} from '@/components/modules/shared';
import { InlineText, InlineTextarea } from '@/components/modules/shared/inline-fields';
import { toast } from '@/hooks';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { formatDateTime } from '@/lib/format';

import { useCountDetail, useDeleteCount, useUpdateCount } from '../hooks';
import type { CellCount, UpdateCellCountRequest } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// COUNT DETAIL PANEL - Inline editable, auto-save on blur
// ═══════════════════════════════════════════════════════════════════════════

interface CountFormValues {
  sampleId: string;
  erythrocyteAnomalies: string;
  leukocyteAnomalies: string;
  notes: string;
}

// Normal leukocyte differential reference ranges (% of total WBC). Out-of-range
// values are flagged in the panel. Domain knowledge — keep named, not inline.
const WBC_DIFFERENTIAL_RANGES = {
  neutrophils: { min: 40, max: 70 },
  eosinophils: { min: 1, max: 4 },
  basophils: { min: 0, max: 1 },
  monocytes: { min: 2, max: 8 },
  lymphocytes: { min: 20, max: 40 },
} as const;

type DifferentialField = keyof typeof WBC_DIFFERENTIAL_RANGES;

interface Props {
  item: CellCount;
  onClose: () => void;
  onEdit?: () => void;
}

export function CountDetail({ item: initialItem, onClose }: Readonly<Props>) {
  const { data: freshItem } = useCountDetail(initialItem.id);
  const item = freshItem ?? initialItem;

  const { t } = useTranslation();
  const deleteMutation = useDeleteCount();
  const updateMutation = useUpdateCount();

  const form = useForm<CountFormValues>({
    defaultValues: {
      sampleId: item.sampleId ?? '',
      erythrocyteAnomalies: item.erythrocyteAnomalies ?? '',
      leukocyteAnomalies: item.leukocyteAnomalies ?? '',
      notes: item.notes ?? '',
    },
  });

  const { handleFieldBlur, saveStatus } = useInlineAutoSave<
    CountFormValues,
    UpdateCellCountRequest
  >({
    form,
    updateMutation,
    entityId: item.id,
    entityValues: {
      sampleId: item.sampleId ?? '',
      erythrocyteAnomalies: item.erythrocyteAnomalies ?? '',
      leukocyteAnomalies: item.leukocyteAnomalies ?? '',
      notes: item.notes ?? '',
    },
  });

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(item.id);
    toast({ title: t('cellCount.deleted') });
    onClose();
  };

  // Differential percentages are not stored/returned by the backend — derive
  // them from the raw count over the total WBC (rounded to 0.1%). null when the
  // count or the total is missing, so the row falls back to the bare count.
  const computePct = (count: number | null | undefined): number | null =>
    count != null && item.totalWbc ? Math.round((count / item.totalWbc) * 1000) / 10 : null;

  const isAbnormal = (pct: number | null, min: number, max: number) =>
    pct != null && (pct < min || pct > max);

  const pctLabel = (count: number | null | undefined, pct: number | null) => {
    if (count == null) return '—';
    return pct != null ? `${count.toLocaleString()} (${pct}%)` : count.toLocaleString();
  };

  const renderDifferentialRow = (field: DifferentialField) => {
    const count = item[field];
    const pct = computePct(count);
    const { min, max } = WBC_DIFFERENTIAL_RANGES[field];
    return (
      <DetailRow
        key={field}
        label={t(`cellCount.detail.${field}`)}
        value={
          <span className={isAbnormal(pct, min, max) ? 'font-medium text-destructive' : ''}>
            {pctLabel(count, pct)}
          </span>
        }
      />
    );
  };

  return (
    <DetailPanelContent
      title={item.sampleId ?? t('cellCount.title')}
      subtitle={new Date(item.date).toLocaleDateString()}
      actions={
        <DeleteButton onClick={() => void handleDelete()} disabled={deleteMutation.isPending} />
      }
    >
      <div className="space-y-4">
        {/* Leucocytes */}
        <DetailSection title={t('cellCount.sections.leukocytes')}>
          <DetailRow
            label={t('cellCount.detail.totalWbc')}
            value={item.totalWbc?.toLocaleString() ?? '—'}
          />
          {(Object.keys(WBC_DIFFERENTIAL_RANGES) as DifferentialField[]).map(renderDifferentialRow)}
        </DetailSection>

        {/* Erythrocytes & Plaquettes */}
        <DetailSection title={t('cellCount.sections.erythrocytes')}>
          <DetailRow
            label={t('cellCount.detail.erythrocytes')}
            value={item.erythrocytes?.toLocaleString() ?? '—'}
          />
          <DetailRow
            label={t('cellCount.detail.platelets')}
            value={item.platelets?.toLocaleString() ?? '—'}
          />
        </DetailSection>

        {/* Echantillon */}
        <DetailSection title={t('cellCount.sections.sample')}>
          <InlineText
            label={t('cellCount.detail.sampleId')}
            registration={form.register('sampleId')}
            onFieldBlur={() => handleFieldBlur('sampleId')}
            placeholder={t('cellCount.editor.sampleId')}
            saveStatus={saveStatus}
          />
          <DetailRow
            label={t('cellCount.detail.date')}
            value={new Date(item.date).toLocaleDateString()}
          />
          <DetailRow
            label={t('cellCount.detail.volume')}
            value={item.volume != null ? `${item.volume} ${t('cellCount.units.ul')}` : '—'}
          />
          <DetailRow
            label={t('cellCount.detail.dilutionFactor')}
            value={item.dilutionFactor?.toString() ?? '—'}
          />
          <DetailRow
            label={t('cellCount.detail.concentration')}
            value={
              item.concentration != null
                ? `${item.concentration.toLocaleString()} ${t('cellCount.units.cellsPerUl')}`
                : '—'
            }
          />
        </DetailSection>

        {/* Anomalies */}
        <DetailSection title={t('cellCount.sections.anomalies')}>
          <InlineTextarea
            label={t('cellCount.detail.erythrocyteAnomalies')}
            registration={form.register('erythrocyteAnomalies')}
            onFieldBlur={() => handleFieldBlur('erythrocyteAnomalies')}
            placeholder={t('cellCount.editor.erythrocyteAnomalies')}
            rows={3}
          />
          <InlineTextarea
            label={t('cellCount.detail.leukocyteAnomalies')}
            registration={form.register('leukocyteAnomalies')}
            onFieldBlur={() => handleFieldBlur('leukocyteAnomalies')}
            placeholder={t('cellCount.editor.leukocyteAnomalies')}
            rows={3}
          />
        </DetailSection>

        {/* Notes */}
        <InlineTextarea
          label={t('cellCount.detail.notes')}
          registration={form.register('notes')}
          onFieldBlur={() => handleFieldBlur('notes')}
          placeholder={t('cellCount.editor.notes')}
          rows={4}
        />

        {/* Metadata */}
        <DetailSection title={t('common.information')} icon={Clock}>
          <DetailRow
            label={t('cellCount.detail.createdAt')}
            value={formatDateTime(item.createdAt)}
          />
          <DetailRow
            label={t('cellCount.detail.updatedAt')}
            value={formatDateTime(item.updatedAt)}
          />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
