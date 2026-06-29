import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { useLabels } from '@/hooks/use-labels';
import { toDisplay } from '@/lib/to-display';

import type { MicroPlate, Well } from './types';

// ===============================================================
// MICROPLATE CONFIG - Module configuration for collection layout
// ===============================================================

// --- Plate Columns ---

export function getPlateColumns(_data: MicroPlate[], t: TFunction): ColumnDef<MicroPlate>[] {
  return [
    {
      key: 'name',
      header: t('microplate.name'),
      sortable: true,
      render: (value) => <span className="truncate font-medium">{toDisplay(value)}</span>,
    },
    {
      key: 'format',
      header: t('microplate.format'),
      sortable: true,
      width: '100px',
      render: (value) => (
        <Badge variant="outline" size="sm">
          {toDisplay(value)} {t('microplate.wells')}
        </Badge>
      ),
    },
    {
      key: 'wellCount',
      header: t('microplate.wellCount'),
      sortable: true,
      width: '120px',
      render: (value) => <span className="text-sm text-muted-foreground">{toDisplay(value)}</span>,
    },
    {
      key: 'updatedAt',
      header: t('microplate.updatedAt'),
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

// --- Plate Card Config ---

export function getPlateCardConfig(t: TFunction): CardConfig<MicroPlate> {
  return {
    titleField: 'name',
    descriptionField: 'description',
    infoFields: [
      {
        key: 'format',
        label: t('microplate.format'),
        render: (value) => (
          <Badge variant="outline" size="sm">
            {toDisplay(value)} {t('microplate.wells')}
          </Badge>
        ),
      },
      {
        key: 'wellCount',
        label: t('microplate.wellCount'),
        render: (value) => (
          <span className="text-xs text-muted-foreground">{toDisplay(value)}</span>
        ),
      },
    ],
  };
}

// --- Plate Stats ---

export function computePlateStats(data: MicroPlate[], t: TFunction): StatItem[] {
  const total = data.length;
  const totalWells = data.reduce((sum, p) => sum + p.wellCount, 0);

  return [
    { label: t('microplate.stats.plates'), value: total },
    { label: t('microplate.stats.wells'), value: totalWells },
  ];
}

// --- Filter Configuration ---

/** Hook that builds filters dynamically from labels API */
export function usePlateFilters(): FilterConfig[] {
  const { t } = useTranslation();
  const { data: formatLabels } = useLabels('microplate', 'FORMAT');

  return [
    {
      key: 'format',
      label: t('microplate.filters.format'),
      type: 'multi-select',
      options: (formatLabels ?? []).map((l) => ({
        value: l.value,
        label: `${l.value} ${t('microplate.wells')}`,
      })),
    },
  ];
}

// --- Well Columns ---

export function getWellColumns(_data: Well[], t: TFunction): ColumnDef<Well>[] {
  return [
    {
      key: 'row',
      header: t('microplate.well.row'),
      sortable: true,
      width: '80px',
      render: (value, row) => (
        <span className="font-medium">
          {toDisplay(value)}
          {row.column}
        </span>
      ),
    },
    {
      key: 'sampleType',
      header: t('microplate.well.sampleType'),
      sortable: true,
      width: '130px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="secondary" size="sm">
            {toDisplay(value)}
          </Badge>
        );
      },
    },
    {
      key: 'content',
      header: t('microplate.well.content'),
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'concentration',
      header: t('microplate.well.concentration'),
      sortable: true,
      width: '120px',
      render: (value) => {
        if (value == null) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'volume',
      header: t('microplate.well.volume'),
      sortable: true,
      width: '100px',
      render: (value) => {
        if (value == null) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{toDisplay(value)}</span>;
      },
    },
  ];
}

// --- Well Card Config ---

export function getWellCardConfig(t: TFunction): CardConfig<Well> {
  return {
    titleField: 'row',
    descriptionField: 'content',
    infoFields: [
      {
        key: 'sampleType',
        label: t('microplate.well.sampleType'),
        render: (value) => {
          if (!value) return <span className="text-xs text-muted-foreground">—</span>;
          return <span className="text-xs">{toDisplay(value)}</span>;
        },
      },
      {
        key: 'concentration',
        label: t('microplate.well.concentration'),
        render: (value) => {
          if (value == null) return <span className="text-xs text-muted-foreground">—</span>;
          return <span className="text-xs">{toDisplay(value)}</span>;
        },
      },
    ],
  };
}
