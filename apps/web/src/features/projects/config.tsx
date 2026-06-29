import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';
import { toDisplay } from '@/lib/to-display';

import type { Experiment, Milestone, Project, ProjectStatus } from './types';
import { getProjectStatusKey } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PROJECTS CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Helpers ───

const STATUS_BADGE_VARIANT: Record<ProjectStatus, 'secondary' | 'success' | 'outline' | 'default'> =
  {
    DRAFT: 'secondary',
    ACTIVE: 'success',
    COMPLETED: 'default',
    ARCHIVED: 'outline',
  };

// ─── Project Columns ───

export function getProjectColumns(_data: Project[], t: TFunction): ColumnDef<Project>[] {
  return [
    {
      key: 'name',
      header: t('projects.columns.name'),
      sortable: true,
      render: (value) => <span className="truncate font-medium">{toDisplay(value)}</span>,
    },
    {
      key: 'status',
      header: t('projects.columns.status'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant={STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getProjectStatusKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'startDate',
      header: t('projects.columns.startDate'),
      sortable: true,
      width: '120px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">{formatDate(toDisplay(value))}</span>
        );
      },
    },
    {
      key: 'endDate',
      header: t('projects.columns.endDate'),
      sortable: true,
      width: '120px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">{formatDate(toDisplay(value))}</span>
        );
      },
    },
    {
      key: 'memberCount',
      header: t('projects.columns.members'),
      width: '100px',
      render: (value) => <span className="text-sm text-muted-foreground">{toDisplay(value)}</span>,
    },
    {
      key: 'milestoneCount',
      header: t('projects.columns.milestones'),
      width: '100px',
      render: (value) => <span className="text-sm text-muted-foreground">{toDisplay(value)}</span>,
    },
  ];
}

// ─── Filter Configuration ───

export function useProjectFilters(): FilterConfig[] {
  const { t } = useTranslation();
  return [
    {
      key: 'status',
      label: t('projects.filters.status'),
      type: 'multi-select',
      options: [
        { value: 'DRAFT', label: t('projects.status.DRAFT') },
        { value: 'ACTIVE', label: t('projects.status.ACTIVE') },
        { value: 'COMPLETED', label: t('projects.status.COMPLETED') },
        { value: 'ARCHIVED', label: t('projects.status.ARCHIVED') },
      ],
      defaultValue: ['ACTIVE', 'DRAFT'],
    },
  ];
}

// ─── Stats ───

export function computeProjectStats(data: Project[], t: TFunction): StatItem[] {
  const total = data.length;
  const active = data.filter((p) => p.status === 'ACTIVE').length;
  const totalMilestones = data.reduce((sum, p) => sum + p.milestoneCount, 0);

  return [
    { label: t('projects.stats.total'), value: total },
    { label: t('projects.stats.active'), value: active, color: 'default' },
    { label: t('projects.stats.milestones'), value: totalMilestones },
  ];
}

// ─── Milestone Columns ───

export function getMilestoneColumns(_data: Milestone[], t: TFunction): ColumnDef<Milestone>[] {
  return [
    {
      key: 'name',
      header: t('projects.milestone.name'),
      sortable: true,
      render: (value) => <span className="truncate font-medium">{toDisplay(value)}</span>,
    },
    {
      key: 'status',
      header: t('projects.columns.status'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant={STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getProjectStatusKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'dueDate',
      header: t('projects.milestone.dueDate'),
      sortable: true,
      width: '130px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        const overdue = new Date(toDisplay(value)) < new Date();
        return (
          <span
            className={overdue ? 'font-medium text-amber-600' : 'text-sm text-muted-foreground'}
          >
            {formatDate(toDisplay(value))}
          </span>
        );
      },
    },
  ];
}

// ─── Experiment Columns ───

export function getExperimentColumns(_data: Experiment[], t: TFunction): ColumnDef<Experiment>[] {
  return [
    {
      key: 'name',
      header: t('projects.experiment.name'),
      sortable: true,
      render: (value) => <span className="truncate font-medium">{toDisplay(value)}</span>,
    },
    {
      key: 'status',
      header: t('projects.columns.status'),
      width: '120px',
      render: (_value, row) => (
        <Badge variant={STATUS_BADGE_VARIANT[row.status]} size="sm">
          {t(getProjectStatusKey(row.status))}
        </Badge>
      ),
    },
    {
      key: 'assigneeName',
      header: t('projects.experiment.assignee'),
      width: '150px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm">{toDisplay(value)}</span>;
      },
    },
    {
      key: 'startDate',
      header: t('projects.columns.startDate'),
      sortable: true,
      width: '120px',
      render: (value) => {
        if (!value) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="text-sm text-muted-foreground">{formatDate(toDisplay(value))}</span>
        );
      },
    },
  ];
}
