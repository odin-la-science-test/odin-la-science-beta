import type { TFunction } from 'i18next';
import { Package } from 'lucide-react';

import type { CardConfig, ColumnDef } from '@/components/modules/types';

import type { Signet } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNETS CONFIG - Module configuration for signet layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Table Columns ───

export function getSignetColumns(_data: Signet[], t: TFunction): ColumnDef<Signet>[] {
  return [
    {
      key: 'name',
      header: t('signets.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'description',
      header: t('signets.description'),
      render: (_value, row) => {
        const text = row.description;
        if (!text) return <span className="text-muted-foreground">—</span>;
        const truncated = text.length > 80 ? text.slice(0, 80) + '...' : text;
        return <span className="truncate text-sm">{truncated}</span>;
      },
    },
    {
      key: 'items',
      header: t('signets.items'),
      width: '100px',
      render: (_value, row) => {
        const items = row.items;
        return (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Package className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{items.length}</span>
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      header: t('signets.addedAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.createdAt).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

// ─── Card Configuration ───

export function getSignetCardConfig(t: TFunction): CardConfig<Signet> {
  return {
    titleField: 'name',
    descriptionField: 'description',
    descriptionLabel: t('signets.description'),
    infoFields: [
      {
        key: 'items',
        label: t('signets.items'),
        render: (_value, row) => {
          const items = row.items;
          return (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Package className="h-3 w-3 shrink-0" strokeWidth={1.5} />
              <span>{t('signets.itemCount', { count: items.length })}</span>
            </div>
          );
        },
      },
    ],
  };
}

// ─── Export Columns ───

export function getSignetExportColumns(
  _data: Signet[],
  t: TFunction,
): { key: keyof Signet; header: string }[] {
  return [
    { key: 'id', header: t('common.id') },
    { key: 'name', header: t('signets.name') },
    { key: 'description', header: t('signets.description') },
    { key: 'createdAt', header: t('signets.addedAt') },
  ];
}
