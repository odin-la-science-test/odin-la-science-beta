import type { TFunction } from 'i18next';

import type { ColumnDef, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { ArchiveEntry } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ARCHIVE CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

function truncate(text: string | null, maxLength = 40): string {
  if (!text) return '';
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}

// ─── Table Columns ───

export function getArchiveColumns(_data: ArchiveEntry[], t: TFunction): ColumnDef<ArchiveEntry>[] {
  return [
    {
      key: 'entityType',
      header: t('archive.columns.entityType'),
      sortable: true,
      render: (_value, row) => <span className="text-sm font-medium">{row.entityType}</span>,
    },
    {
      key: 'sourceModule',
      header: t('archive.columns.sourceModule'),
      sortable: true,
      width: '140px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{row.sourceModule}</span>
      ),
    },
    {
      key: 'archivedAt',
      header: t('archive.columns.archivedAt'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.archivedAt)}</span>
      ),
    },
    {
      key: 'tags',
      header: t('archive.columns.tags'),
      width: '150px',
      render: (_value, row) => {
        if (!row.tags) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{truncate(row.tags)}</span>;
      },
    },
    {
      key: 'notes',
      header: t('archive.columns.notes'),
      width: '180px',
      render: (_value, row) => {
        if (!row.notes) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{truncate(row.notes)}</span>;
      },
    },
  ];
}

// ─── Stats Computation ───

export function computeArchiveStats(data: ArchiveEntry[], t: TFunction): StatItem[] {
  const total = data.length;

  // Top 3 source modules
  const moduleCounts = new Map<string, number>();
  for (const entry of data) {
    moduleCounts.set(entry.sourceModule, (moduleCounts.get(entry.sourceModule) ?? 0) + 1);
  }
  const topModules = [...moduleCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const stats: StatItem[] = [{ label: t('archive.stats.total'), value: total }];

  for (const [moduleName, count] of topModules) {
    stats.push({ label: moduleName, value: count });
  }

  return stats;
}
