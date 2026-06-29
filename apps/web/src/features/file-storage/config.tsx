import type { TFunction } from 'i18next';

import type { ColumnDef, StatItem } from '@/components/modules/types';
import { formatDate, formatFileSize } from '@/lib/format';

import type { StoredFile } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// FILE STORAGE CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// --- Table Columns ---

export function getFileColumns(_data: StoredFile[], t: TFunction): ColumnDef<StoredFile>[] {
  return [
    {
      key: 'name',
      header: t('fileStorage.columns.name'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'path',
      header: t('fileStorage.columns.path'),
      sortable: true,
      width: '150px',
      render: (_value, row) => {
        if (!row.path) return <span className="text-muted-foreground">/</span>;
        return <span className="truncate text-sm text-muted-foreground">{row.path}</span>;
      },
    },
    {
      key: 'formattedSize',
      header: t('fileStorage.columns.size'),
      sortable: true,
      width: '100px',
      render: (_value, row) => <span className="text-sm">{row.formattedSize}</span>,
    },
    {
      key: 'mimeType',
      header: t('fileStorage.columns.type'),
      sortable: true,
      width: '140px',
      render: (_value, row) => {
        if (!row.mimeType) return <span className="text-muted-foreground">-</span>;
        return <span className="truncate text-sm text-muted-foreground">{row.mimeType}</span>;
      },
    },
    {
      key: 'createdAt',
      header: t('fileStorage.columns.createdAt'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ];
}

// --- Stats Computation ---

export function computeFileStats(data: StoredFile[], t: TFunction): StatItem[] {
  const totalFiles = data.length;
  const totalBytes = data.reduce((sum, f) => sum + f.size, 0);

  return [
    { label: t('fileStorage.stats.totalFiles'), value: totalFiles },
    { label: t('fileStorage.stats.totalSize'), value: formatFileSize(totalBytes) },
  ];
}
