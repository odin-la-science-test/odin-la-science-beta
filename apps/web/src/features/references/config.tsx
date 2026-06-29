import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { useLabels } from '@/hooks/use-labels';
import { toDisplay } from '@/lib/to-display';

import { getReferenceTypeLabelKey, type Reference } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCES CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Table Columns ───

export function getReferenceColumns(_data: Reference[], t: TFunction): ColumnDef<Reference>[] {
  return [
    {
      key: 'title',
      header: t('references.columns.title'),
      sortable: true,
      render: (_value, row) => (
        <span className="block max-w-[300px] truncate font-medium">{row.title}</span>
      ),
    },
    {
      key: 'authors',
      header: t('references.columns.authors'),
      width: '180px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="block max-w-[180px] truncate text-sm">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'journal',
      header: t('references.columns.journal'),
      width: '150px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="block max-w-[150px] truncate text-sm">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'year',
      header: t('references.columns.year'),
      sortable: true,
      width: '80px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'type',
      header: t('references.columns.type'),
      width: '120px',
      render: (_value, row) => {
        if (!row.type) return <span className="text-muted-foreground">—</span>;
        return (
          <Badge variant="outline" size="sm">
            {t(getReferenceTypeLabelKey(row.type))}
          </Badge>
        );
      },
    },
    {
      key: 'doi',
      header: t('references.columns.doi'),
      width: '120px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <a
            href={`https://doi.org/${toDisplay(value)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block max-w-[120px] truncate text-sm text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {toDisplay(value)}
          </a>
        );
      },
    },
  ];
}

// ─── Filter Configuration ───

export function useReferenceFilters(): FilterConfig[] {
  const { t } = useTranslation();
  const { data: typeLabels } = useLabels('references', 'TYPE');

  return [
    {
      key: 'type',
      label: t('references.filters.type'),
      type: 'multi-select',
      options: (typeLabels ?? []).map((l) => ({ value: l.value, label: l.value })),
    },
  ];
}

// ─── Stats Computation ───

export function computeReferenceStats(data: Reference[], t: TFunction): StatItem[] {
  const total = data.length;

  // Count by type, get top 3
  const typeCounts = new Map<string, number>();
  for (const ref of data) {
    if (ref.type) {
      typeCounts.set(ref.type, (typeCounts.get(ref.type) ?? 0) + 1);
    }
  }

  const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const stats: StatItem[] = [{ label: t('references.stats.total'), value: total }];

  for (const [type, count] of topTypes) {
    stats.push({ label: type, value: count });
  }

  return stats;
}

// ─── Export Columns ───

export function getReferenceExportColumns(
  _data: Reference[],
  t: TFunction,
): { key: keyof Reference; header: string }[] {
  return [
    { key: 'title', header: t('references.columns.title') },
    { key: 'authors', header: t('references.columns.authors') },
    { key: 'journal', header: t('references.columns.journal') },
    { key: 'year', header: t('references.columns.year') },
    { key: 'type', header: t('references.columns.type') },
    { key: 'doi', header: t('references.columns.doi') },
    { key: 'tags', header: t('references.detail.tags') },
  ];
}
