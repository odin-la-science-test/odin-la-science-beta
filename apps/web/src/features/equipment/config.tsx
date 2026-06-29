import type { TFunction } from 'i18next';

import { Badge, ModuleLink } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { Equipment } from './types';
import {
  EQUIPMENT_STATUS_BADGE_VARIANT,
  getEquipmentStatusLabelKey,
  isMaintenanceOverdue,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

function isMaintenanceSoon(dateStr: string | null, days = 30): boolean {
  if (!dateStr) return false;
  const maintenanceDate = new Date(dateStr);
  const threshold = new Date();
  threshold.setDate(threshold.getDate() + days);
  return maintenanceDate >= new Date() && maintenanceDate <= threshold;
}

// ─── Table Columns ───

export function getEquipmentColumns(_data: Equipment[], t: TFunction): ColumnDef<Equipment>[] {
  return [
    {
      key: 'name',
      header: t('equipment.columns.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'type',
      header: t('equipment.columns.type'),
      width: '130px',
      render: (_value, row) => {
        if (!row.type) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.type}</span>;
      },
    },
    {
      key: 'brand',
      header: t('equipment.columns.brand'),
      width: '130px',
      render: (_value, row) => {
        if (!row.brand) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{row.brand}</span>;
      },
    },
    {
      key: 'status',
      header: t('equipment.columns.status'),
      width: '150px',
      render: (_value, row) => (
        <Badge variant={EQUIPMENT_STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getEquipmentStatusLabelKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'nextMaintenanceDate',
      header: t('equipment.columns.maintenance'),
      sortable: true,
      width: '140px',
      render: (_value, row) => {
        const dateStr = row.nextMaintenanceDate;
        if (!dateStr) return <span className="text-muted-foreground">—</span>;
        const overdue = isMaintenanceOverdue(dateStr);
        const soon = isMaintenanceSoon(dateStr);
        let dateClass = 'text-sm text-muted-foreground';
        if (overdue) dateClass = 'font-medium text-destructive';
        else if (soon) dateClass = 'font-medium text-warning';
        return <span className={dateClass}>{formatDate(dateStr)}</span>;
      },
    },
    {
      key: 'fullPathNames',
      header: t('equipment.columns.location'),
      width: '140px',
      render: (_value, row) => {
        if (!row.fullPathNames) return <span className="text-muted-foreground">—</span>;
        return (
          <ModuleLink to="/lab/storage" entityId={row.locationId ?? undefined}>
            {row.fullPathNames}
          </ModuleLink>
        );
      },
    },
  ];
}

// ─── Filter Configuration ───

// Card config for the Kanban / Calendar rich views — without titleField these
// renderers fall back to the raw numeric id (the reported "autre bug").
export function getEquipmentCardConfig(t: TFunction): CardConfig<Equipment> {
  return {
    titleField: 'name',
    subtitleField: 'brand',
    badges: [
      {
        key: 'status',
        label: t('equipment.columns.status'),
        render: (_value, row) => (
          <Badge variant={EQUIPMENT_STATUS_BADGE_VARIANT[row.status]} size="sm">
            {t(getEquipmentStatusLabelKey(row.status))}
          </Badge>
        ),
      },
    ],
  };
}

export function getEquipmentFilters(t: TFunction): FilterConfig[] {
  return [
    {
      key: 'status',
      label: t('equipment.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'OPERATIONAL', label: t('equipment.status.OPERATIONAL') },
        { value: 'MAINTENANCE', label: t('equipment.status.MAINTENANCE') },
        { value: 'OUT_OF_SERVICE', label: t('equipment.status.OUT_OF_SERVICE') },
      ],
    },
  ];
}

// ─── Stats Computation ───

export function computeEquipmentStats(data: Equipment[], t: TFunction): StatItem[] {
  const total = data.length;
  const operationalCount = data.filter((e) => e.status === 'OPERATIONAL').length;
  const maintenanceCount = data.filter((e) => e.status === 'MAINTENANCE').length;
  const outOfServiceCount = data.filter((e) => e.status === 'OUT_OF_SERVICE').length;

  return [
    { label: t('equipment.stats.total'), value: total },
    {
      label: t('equipment.stats.operational'),
      value: operationalCount,
      color: 'success',
      trend: operationalCount > 0 ? { value: operationalCount, direction: 'up' } : undefined,
    },
    {
      label: t('equipment.stats.maintenance'),
      value: maintenanceCount,
      color: maintenanceCount > 0 ? 'warning' : 'default',
      trend: maintenanceCount > 0 ? { value: maintenanceCount, direction: 'up' } : undefined,
    },
    {
      label: t('equipment.stats.outOfService'),
      value: outOfServiceCount,
      color: outOfServiceCount > 0 ? 'destructive' : 'default',
      trend: outOfServiceCount > 0 ? { value: outOfServiceCount, direction: 'up' } : undefined,
    },
  ];
}

// ─── Export Columns ───

export function getEquipmentExportColumns(
  _data: Equipment[],
  t: TFunction,
): { key: keyof Equipment; header: string }[] {
  return [
    { key: 'name', header: t('equipment.columns.name') },
    { key: 'type', header: t('equipment.columns.type') },
    { key: 'brand', header: t('equipment.columns.brand') },
    { key: 'status', header: t('equipment.columns.status') },
    { key: 'nextMaintenanceDate', header: t('equipment.columns.maintenance') },
    { key: 'fullPathNames', header: t('equipment.columns.location') },
  ];
}
