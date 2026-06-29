import type { TFunction } from 'i18next';

import type { ColumnDef, StatItem } from '@/components/modules/types';

import type { Supplier } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIERS CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// --- Table Columns ---

export function getSupplierColumns(_data: Supplier[], t: TFunction): ColumnDef<Supplier>[] {
  return [
    {
      key: 'name',
      header: t('suppliers.columns.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'email',
      header: t('suppliers.columns.email'),
      sortable: true,
      width: '200px',
      render: (_value, row) => {
        if (!row.email) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.email}</span>;
      },
    },
    {
      key: 'phone',
      header: t('suppliers.columns.phone'),
      width: '150px',
      render: (_value, row) => {
        if (!row.phone) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{row.phone}</span>;
      },
    },
    {
      key: 'paymentTerms',
      header: t('suppliers.columns.paymentTerms'),
      width: '150px',
      render: (_value, row) => {
        if (!row.paymentTerms) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{row.paymentTerms}</span>;
      },
    },
  ];
}

// --- Stats Computation ---

export function computeSupplierStats(data: Supplier[], t: TFunction): StatItem[] {
  return [{ label: t('suppliers.stats.total'), value: data.length }];
}
