import type { TFunction } from 'i18next';

import type { ColumnDef, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { CellCount } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL COUNT CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

function hasAnomalies(item: CellCount): boolean {
  return [item.erythrocyteAnomalies, item.leukocyteAnomalies].some(Boolean);
}

// ─── Table Columns ───

export function getCountColumns(_data: CellCount[], t: TFunction): ColumnDef<CellCount>[] {
  return [
    {
      key: 'date',
      header: t('cellCount.columns.date'),
      sortable: true,
      width: '110px',
      render: (_value, row) => {
        const dateStr = row.date;
        return <span className="text-sm">{formatDate(dateStr)}</span>;
      },
    },
    {
      key: 'sampleId',
      header: t('cellCount.columns.sampleId'),
      sortable: true,
      render: (_value, row) => {
        if (!row.sampleId) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate font-medium">{row.sampleId}</span>;
      },
    },
    {
      key: 'totalWbc',
      header: t('cellCount.columns.totalWbc'),
      sortable: true,
      width: '110px',
      render: (_value, row) => {
        if (row.totalWbc == null) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{row.totalWbc.toLocaleString()}</span>;
      },
    },
    {
      key: 'concentration',
      header: t('cellCount.columns.concentration'),
      sortable: true,
      width: '140px',
      render: (_value, row) => {
        if (row.concentration == null) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm">
            {row.concentration.toLocaleString()} {t('cellCount.units.cellsPerUl')}
          </span>
        );
      },
    },
    {
      key: 'notes',
      header: t('cellCount.columns.notes'),
      render: (_value, row) => {
        if (!row.notes) return <span className="text-muted-foreground">—</span>;
        const text = row.notes;
        return (
          <span className="truncate text-sm text-muted-foreground">
            {text.length > 40 ? `${text.slice(0, 40)}...` : text}
          </span>
        );
      },
    },
  ];
}

// ─── Stats Computation ───

export function computeCountStats(data: CellCount[], t: TFunction): StatItem[] {
  const total = data.length;
  const withWbc = data.filter((c) => c.totalWbc != null);
  const avgWbc =
    withWbc.length > 0
      ? Math.round(withWbc.reduce((sum, c) => sum + (c.totalWbc ?? 0), 0) / withWbc.length)
      : 0;
  const anomalyCount = data.filter(hasAnomalies).length;

  return [
    { label: t('cellCount.stats.total'), value: total },
    { label: t('cellCount.stats.averageWbc'), value: avgWbc.toLocaleString() },
    {
      label: t('cellCount.stats.withAnomalies'),
      value: anomalyCount,
      color: anomalyCount > 0 ? 'warning' : 'default',
    },
  ];
}

// ─── Export Columns ───

export function getCountExportColumns(
  _data: CellCount[],
  t: TFunction,
): { key: keyof CellCount; header: string }[] {
  return [
    { key: 'date', header: t('cellCount.columns.date') },
    { key: 'sampleId', header: t('cellCount.columns.sampleId') },
    { key: 'totalWbc', header: t('cellCount.detail.totalWbc') },
    { key: 'neutrophils', header: t('cellCount.detail.neutrophils') },
    { key: 'eosinophils', header: t('cellCount.detail.eosinophils') },
    { key: 'basophils', header: t('cellCount.detail.basophils') },
    { key: 'monocytes', header: t('cellCount.detail.monocytes') },
    { key: 'lymphocytes', header: t('cellCount.detail.lymphocytes') },
    { key: 'erythrocytes', header: t('cellCount.detail.erythrocytes') },
    { key: 'platelets', header: t('cellCount.detail.platelets') },
    { key: 'concentration', header: t('cellCount.detail.concentration') },
    { key: 'volume', header: t('cellCount.detail.volume') },
    { key: 'dilutionFactor', header: t('cellCount.detail.dilutionFactor') },
    { key: 'erythrocyteAnomalies', header: t('cellCount.detail.erythrocyteAnomalies') },
    { key: 'leukocyteAnomalies', header: t('cellCount.detail.leukocyteAnomalies') },
    { key: 'notes', header: t('cellCount.detail.notes') },
  ];
}
