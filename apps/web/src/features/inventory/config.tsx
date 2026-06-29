import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { AlertTriangle } from 'lucide-react';

import { Badge, ModuleLink } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { useLabels } from '@/hooks/use-labels';
import { formatDate } from '@/lib/format';

import type { InventoryItem } from './types';
import {
  getInventoryTypeLabelKey,
  getInventoryUnitLabelKey,
  INVENTORY_TYPE_BADGE_VARIANT,
  isExpired,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// INVENTORY CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

function isExpiringSoon(dateStr: string | null, days = 30): boolean {
  if (!dateStr) return false;
  const expDate = new Date(dateStr);
  const threshold = new Date();
  threshold.setDate(threshold.getDate() + days);
  return expDate >= new Date() && expDate <= threshold;
}

// ─── Table Columns ───

export function getItemColumns(_data: InventoryItem[], t: TFunction): ColumnDef<InventoryItem>[] {
  return [
    {
      key: 'name',
      header: t('inventory.columns.name'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{row.name}</span>
          {row.lowStock && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />}
        </div>
      ),
    },
    {
      key: 'type',
      header: t('inventory.columns.type'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <Badge variant={INVENTORY_TYPE_BADGE_VARIANT[row.type]} size="sm">
          {t(getInventoryTypeLabelKey(row.type))}
        </Badge>
      ),
    },
    {
      key: 'quantity',
      header: t('inventory.columns.quantity'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const unitLabel = row.unit ? t(getInventoryUnitLabelKey(row.unit)) : '';
        return (
          <span className={row.lowStock ? 'font-medium text-warning' : 'text-sm'}>
            {row.quantity}
            {unitLabel ? ` ${unitLabel}` : ''}
          </span>
        );
      },
    },
    {
      key: 'supplier',
      header: t('inventory.columns.supplier'),
      sortable: true,
      width: '150px',
      render: (_value, row) => {
        if (!row.supplier) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.supplier}</span>;
      },
    },
    {
      key: 'expirationDate',
      header: t('inventory.columns.expiration'),
      sortable: true,
      width: '130px',
      render: (_value, row) => {
        const dateStr = row.expirationDate;
        if (!dateStr) return <span className="text-muted-foreground">—</span>;
        const expired = isExpired(dateStr);
        const expiring = isExpiringSoon(dateStr);
        let dateClass = 'text-sm text-muted-foreground';
        if (expired) dateClass = 'font-medium text-destructive';
        else if (expiring) dateClass = 'font-medium text-warning';
        return <span className={dateClass}>{formatDate(dateStr)}</span>;
      },
    },
    {
      key: 'fullPath',
      header: t('inventory.columns.location'),
      width: '140px',
      // Storage breadcrumbs are long; allow up to 2 lines before the ellipsis.
      wrap: 'clamp-2',
      render: (_value, row) => {
        if (!row.fullPath) return <span className="text-muted-foreground">—</span>;
        return (
          <ModuleLink to="/lab/storage" entityId={row.storageLocationId ?? undefined}>
            {row.fullPath}
          </ModuleLink>
        );
      },
    },
  ];
}

// ─── Filter Configuration ───

/** Hook that builds filters dynamically from labels API */
export function useItemFilters(): FilterConfig[] {
  const { t } = useTranslation();
  const { data: typeLabels } = useLabels('inventory', 'ITEM_TYPE');

  return [
    {
      key: 'type',
      label: t('inventory.filters.type'),
      type: 'multi-select',
      options: (typeLabels ?? []).map((l) => ({ value: l.value, label: l.value })),
    },
    {
      // `status` is DERIVED, not a real InventoryItem field (issue #269):
      // low-stock = backend-computed `lowStock` flag, expired = expirationDate
      // in the past. Each option carries a `predicate` so `matchesFilter`
      // evaluates computed state instead of a non-existent `status` field.
      // 'all' = no filter (always true). The FilterOption.predicate signature is
      // item-agnostic so we narrow `unknown` → InventoryItem here.
      key: 'status',
      label: t('inventory.filters.status'),
      type: 'select',
      options: [
        { value: 'all', label: t('inventory.filters.all'), predicate: () => true },
        {
          value: 'low-stock',
          label: t('inventory.filters.lowStock'),
          predicate: (item) => (item as InventoryItem).lowStock,
        },
        {
          value: 'expired',
          label: t('inventory.filters.expired'),
          predicate: (item) => isExpired((item as InventoryItem).expirationDate),
        },
      ],
    },
  ];
}

// ─── Stats Computation ───

export function computeItemStats(data: InventoryItem[], t: TFunction): StatItem[] {
  const total = data.length;
  const lowStockCount = data.filter((item) => item.lowStock).length;
  const expiredCount = data.filter((item) => isExpired(item.expirationDate)).length;

  return [
    { label: t('inventory.stats.total'), value: total },
    {
      label: t('inventory.stats.lowStock'),
      value: lowStockCount,
      color: lowStockCount > 0 ? 'warning' : 'default',
      trend: lowStockCount > 0 ? { value: lowStockCount, direction: 'up' } : undefined,
    },
    {
      label: t('inventory.stats.expired'),
      value: expiredCount,
      color: expiredCount > 0 ? 'destructive' : 'default',
      trend: expiredCount > 0 ? { value: expiredCount, direction: 'up' } : undefined,
    },
  ];
}

// ─── Export Columns ───

export function getItemExportColumns(
  _data: InventoryItem[],
  t: TFunction,
): { key: keyof InventoryItem; header: string }[] {
  return [
    { key: 'name', header: t('inventory.columns.name') },
    { key: 'type', header: t('inventory.columns.type') },
    { key: 'quantity', header: t('inventory.columns.quantity') },
    { key: 'unit', header: t('inventory.detail.unit') },
    { key: 'lotNumber', header: t('inventory.detail.lotNumber') },
    { key: 'supplier', header: t('inventory.columns.supplier') },
    { key: 'expirationDate', header: t('inventory.columns.expiration') },
    { key: 'fullPath', header: t('inventory.columns.location') },
  ];
}
