import type { TFunction } from 'i18next';

import type { ColumnDef, StatItem } from '@/components/modules/types';
import { formatDate, formatFileSize } from '@/lib/format';

import type { PdfDocument } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PDF TOOLKIT CONFIG — columns + stats for the collection layout
// ═══════════════════════════════════════════════════════════════════════════

export function getPdfColumns(_data: PdfDocument[], t: TFunction): ColumnDef<PdfDocument>[] {
  return [
    {
      key: 'name',
      header: t('pdfToolkit.columns.name'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'pageCount',
      header: t('pdfToolkit.columns.pages'),
      sortable: true,
      width: '90px',
      render: (_value, row) => <span className="text-sm">{row.pageCount}</span>,
    },
    {
      key: 'formattedSize',
      header: t('pdfToolkit.columns.size'),
      sortable: true,
      width: '110px',
      render: (_value, row) => <span className="text-sm">{row.formattedSize}</span>,
    },
    {
      key: 'createdAt',
      header: t('pdfToolkit.columns.createdAt'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ];
}

export function computePdfStats(data: PdfDocument[], t: TFunction): StatItem[] {
  const totalBytes = data.reduce((sum, d) => sum + d.size, 0);
  const totalPages = data.reduce((sum, d) => sum + d.pageCount, 0);
  return [
    { label: t('pdfToolkit.stats.totalDocs'), value: data.length },
    { label: t('pdfToolkit.stats.totalPages'), value: totalPages },
    { label: t('pdfToolkit.stats.totalSize'), value: formatFileSize(totalBytes) },
  ];
}
