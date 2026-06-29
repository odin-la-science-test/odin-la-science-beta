import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { useLabels } from '@/hooks/use-labels';

import type { StorageLocation } from './types';
import { getStorageTypeLabelKey, STORAGE_TYPE_BADGE_VARIANT } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Table Columns ───

export function getLocationColumns(
  _data: StorageLocation[],
  t: TFunction,
): ColumnDef<StorageLocation>[] {
  return [
    {
      key: 'name',
      header: t('storage.columns.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'type',
      header: t('storage.columns.type'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <Badge variant={STORAGE_TYPE_BADGE_VARIANT[row.type]} size="sm">
          {t(getStorageTypeLabelKey(row.type))}
        </Badge>
      ),
    },
    {
      key: 'fullPath',
      header: t('storage.columns.path'),
      width: '220px',
      render: (_value, row) => {
        if (!row.fullPath) return <span className="text-muted-foreground">&mdash;</span>;
        return <span className="truncate text-sm text-muted-foreground">{row.fullPath}</span>;
      },
    },
    {
      key: 'temperature',
      header: t('storage.columns.temperature'),
      sortable: true,
      width: '110px',
      render: (_value, row) => {
        if (row.temperature == null) return <span className="text-muted-foreground">&mdash;</span>;
        // eslint-disable-next-line i18next/no-literal-string -- scientific unit
        return <span className="text-sm">{row.temperature}&nbsp;&deg;C</span>;
      },
    },
  ];
}

// ─── Filter Configuration ───

/** Hook that builds filters dynamically from labels API */
export function useLocationFilters(): FilterConfig[] {
  const { t } = useTranslation();
  const { data: typeLabels } = useLabels('storage', 'LOCATION_TYPE');

  return [
    {
      key: 'type',
      label: t('storage.filters.type'),
      type: 'multi-select',
      options: (typeLabels ?? []).map((l) => ({
        value: l.value,
        label: t(getStorageTypeLabelKey(l.value)),
      })),
    },
  ];
}

// ─── Stats Computation ───

export function computeLocationStats(data: StorageLocation[], t: TFunction): StatItem[] {
  const total = data.length;

  // Count by type and pick top 3
  const typeCounts = new Map<string, number>();
  for (const loc of data) {
    typeCounts.set(loc.type, (typeCounts.get(loc.type) ?? 0) + 1);
  }

  const topTypes = [...typeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([type, count]) => ({
      label: t(getStorageTypeLabelKey(type)),
      value: count,
    }));

  return [{ label: t('storage.stats.total'), value: total }, ...topTypes];
}

// ─── Export Columns ───

export function getLocationExportColumns(
  _data: StorageLocation[],
  t: TFunction,
): { key: keyof StorageLocation; header: string }[] {
  return [
    { key: 'name', header: t('storage.columns.name') },
    { key: 'type', header: t('storage.columns.type') },
    { key: 'fullPath', header: t('storage.columns.path') },
    { key: 'temperature', header: t('storage.columns.temperature') },
    { key: 'description', header: t('storage.detail.description') },
  ];
}
