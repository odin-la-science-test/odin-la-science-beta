import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { useLabels } from '@/hooks/use-labels';
import { toDisplay } from '@/lib/to-display';

import type { CellCulture, CryoSample, CultureStatus, MediumChange, Passage } from './types';
import { getCultureStatusLabel } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CELL CULTURE CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

const STATUS_BADGE_VARIANT: Record<CultureStatus, 'success' | 'secondary' | 'destructive'> = {
  ACTIVE: 'success',
  ARCHIVED: 'secondary',
  CONTAMINATED: 'destructive',
};

// ─── Culture Columns ───

export function getCultureColumns(_data: CellCulture[], t: TFunction): ColumnDef<CellCulture>[] {
  return [
    {
      key: 'name',
      header: t('cellCulture.name'),
      sortable: true,
      render: (value) => <span className="truncate font-medium">{toDisplay(value)}</span>,
    },
    {
      key: 'species',
      header: t('cellCulture.species'),
      width: '120px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="outline" size="sm">
            {toDisplay(value)}
          </Badge>
        );
      },
    },
    {
      key: 'strain',
      header: t('cellCulture.strain'),
      width: '100px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm text-muted-foreground">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'status',
      header: t('cellCulture.status'),
      width: '140px',
      render: (_value, row) => (
        <Badge variant={STATUS_BADGE_VARIANT[row.status]} size="sm">
          {getCultureStatusLabel(row.status, t)}
        </Badge>
      ),
    },
    {
      key: 'passageNumber',
      header: t('cellCulture.passageNumber'),
      sortable: true,
      width: '80px',
      render: (value) => <span className="text-sm text-muted-foreground">P{toDisplay(value)}</span>,
    },
    {
      key: 'updatedAt',
      header: t('cellCulture.updatedAt'),
      sortable: true,
      width: '110px',
      render: (value) => (
        <span className="text-sm text-muted-foreground">
          {new Date(toDisplay(value)).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

// ─── Culture Card Config ───

export function getCultureCardConfig(t: TFunction): CardConfig<CellCulture> {
  return {
    titleField: 'name',
    descriptionField: 'notes',
    infoFields: [
      {
        key: 'species',
        label: t('cellCulture.species'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">{toDisplay(value) || '—'}</span>
        ),
      },
      {
        key: 'passageNumber',
        label: t('cellCulture.passageNumber'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">P{toDisplay(value)}</span>
        ),
      },
    ],
  };
}

// ─── Filter Configuration ───

/** Hook that builds filters: status (enum, static) + species (labels, dynamic) */
export function useCultureFilters(): FilterConfig[] {
  const { t } = useTranslation();
  const { data: speciesLabels } = useLabels('cell-culture', 'SPECIES');

  return [
    {
      key: 'status',
      label: t('cellCulture.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'ACTIVE', label: t('cellCulture.statusValues.ACTIVE') },
        { value: 'ARCHIVED', label: t('cellCulture.statusValues.ARCHIVED') },
        { value: 'CONTAMINATED', label: t('cellCulture.statusValues.CONTAMINATED') },
      ],
      defaultValue: ['ACTIVE'],
    },
    {
      key: 'species',
      label: t('cellCulture.filters.species'),
      type: 'multi-select',
      options: (speciesLabels ?? []).map((l) => ({ value: l.value, label: l.value })),
    },
  ];
}

// ─── Stats Computation ───

export function computeCultureStats(data: CellCulture[], t: TFunction): StatItem[] {
  const total = data.length;
  const activeCount = data.filter((c) => c.status === 'ACTIVE').length;
  const contaminatedCount = data.filter((c) => c.status === 'CONTAMINATED').length;

  return [
    { label: t('cellCulture.stats.total'), value: total },
    { label: t('cellCulture.stats.active'), value: activeCount, color: 'default' },
    {
      label: t('cellCulture.stats.contaminated'),
      value: contaminatedCount,
      color: contaminatedCount > 0 ? 'warning' : 'default',
      trend: contaminatedCount > 0 ? { value: contaminatedCount, direction: 'up' } : undefined,
    },
  ];
}

// ─── Passage Columns ───

export function getPassageColumns(_data: Passage[], t: TFunction): ColumnDef<Passage>[] {
  return [
    {
      key: 'passageNumber',
      header: t('cellCulture.passage.number'),
      sortable: true,
      width: '80px',
      render: (value) => <span className="font-medium">P{toDisplay(value)}</span>,
    },
    {
      key: 'date',
      header: t('cellCulture.passage.date'),
      sortable: true,
      width: '120px',
      render: (value) => (
        <span className="text-sm text-muted-foreground">
          {new Date(toDisplay(value)).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      key: 'splitRatio',
      header: t('cellCulture.passage.splitRatio'),
      width: '100px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="outline" size="sm">
            {toDisplay(value)}
          </Badge>
        );
      },
    },
    {
      key: 'performedBy',
      header: t('cellCulture.passage.performedBy'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm text-muted-foreground">{toDisplay(value)}</span>;
      },
    },
  ];
}

// ─── Passage Card Config ───

export function getPassageCardConfig(t: TFunction): CardConfig<Passage> {
  return {
    titleField: 'passageNumber',
    descriptionField: 'notes',
    infoFields: [
      {
        key: 'date',
        label: t('cellCulture.passage.date'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">
            {new Date(toDisplay(value)).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
            })}
          </span>
        ),
      },
      {
        key: 'splitRatio',
        label: t('cellCulture.passage.splitRatio'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">{toDisplay(value) || '—'}</span>
        ),
      },
    ],
  };
}

// ─── Cryo Sample Columns ───

export function getCryoColumns(_data: CryoSample[], t: TFunction): ColumnDef<CryoSample>[] {
  return [
    {
      key: 'frozenAt',
      header: t('cellCulture.cryo.frozenAt'),
      sortable: true,
      width: '120px',
      render: (value) => (
        <span className="text-sm text-muted-foreground">
          {new Date(toDisplay(value)).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      key: 'cellCount',
      header: t('cellCulture.cryo.cellCount'),
      sortable: true,
      width: '120px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">
            {typeof value === 'number' ? value.toLocaleString() : toDisplay(value)}
          </span>
        );
      },
    },
    {
      key: 'viability',
      header: t('cellCulture.cryo.viability'),
      width: '100px',
      render: (value) => {
        if (value == null) return <span className="text-muted-foreground">—</span>;

        return <span className="text-sm text-muted-foreground">{toDisplay(value)}%</span>;
      },
    },
    {
      key: 'storageLocationName',
      header: t('cellCulture.cryo.storageLocation'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm text-muted-foreground">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'frozenBy',
      header: t('cellCulture.cryo.frozenBy'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm text-muted-foreground">{toDisplay(value)}</span>;
      },
    },
  ];
}

// ─── Cryo Sample Card Config ───

export function getCryoCardConfig(t: TFunction): CardConfig<CryoSample> {
  return {
    titleField: 'frozenAt',
    descriptionField: 'notes',
    infoFields: [
      {
        key: 'cellCount',
        label: t('cellCulture.cryo.cellCount'),
        render: (value) => {
          const formatted = typeof value === 'number' ? value.toLocaleString() : toDisplay(value);
          return <span className="text-xs text-muted-foreground">{value ? formatted : '—'}</span>;
        },
      },
      {
        key: 'viability',
        label: t('cellCulture.cryo.viability'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">
            {value != null ? `${toDisplay(value)}%` : '—'}
          </span>
        ),
      },
    ],
  };
}

// ─── Medium Change Columns ───

export function getMediumChangeColumns(
  _data: MediumChange[],
  t: TFunction,
): ColumnDef<MediumChange>[] {
  return [
    {
      key: 'changedAt',
      header: t('cellCulture.mediumChange.date'),
      sortable: true,
      width: '130px',
      render: (value) => (
        <span className="text-sm text-muted-foreground">
          {new Date(toDisplay(value)).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
    {
      key: 'mediumType',
      header: t('cellCulture.mediumChange.mediumType'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="outline" size="sm">
            {toDisplay(value)}
          </Badge>
        );
      },
    },
    {
      key: 'volume',
      header: t('cellCulture.mediumChange.volume'),
      width: '90px',
      render: (value) => {
        if (value == null) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">
            {toDisplay(value)} {t('cellCulture.mediumChange.volumeUnit')}
          </span>
        );
      },
    },
    {
      key: 'performedBy',
      header: t('cellCulture.mediumChange.performedBy'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm text-muted-foreground">{toDisplay(value)}</span>;
      },
    },
  ];
}

// ─── Medium Change Card Config ───

export function getMediumChangeCardConfig(t: TFunction): CardConfig<MediumChange> {
  return {
    titleField: 'changedAt',
    descriptionField: 'notes',
    infoFields: [
      {
        key: 'mediumType',
        label: t('cellCulture.mediumChange.mediumType'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">{toDisplay(value) || '—'}</span>
        ),
      },
      {
        key: 'volume',
        label: t('cellCulture.mediumChange.volume'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">
            {value == null
              ? '—'
              : `${toDisplay(value)} ${t('cellCulture.mediumChange.volumeUnit')}`}
          </span>
        ),
      },
    ],
  };
}
