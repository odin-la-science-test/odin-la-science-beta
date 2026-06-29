import type { TFunction } from 'i18next';
import { Tag } from 'lucide-react';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, StatItem } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { Notebook, NotebookEntry } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTEBOOK CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Notebook Columns ───

export function getNotebookColumns(_data: Notebook[], t: TFunction): ColumnDef<Notebook>[] {
  return [
    {
      key: 'name',
      header: t('notebook.name'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.name}</span>,
    },
    {
      key: 'description',
      header: t('notebook.descriptionLabel'),
      render: (_value, row) => {
        const desc = row.description;
        if (!desc) return <span className="text-muted-foreground">—</span>;
        return <span className="truncate text-sm text-muted-foreground">{desc.slice(0, 80)}</span>;
      },
    },
    {
      key: 'entryCount',
      header: t('notebook.entryCount'),
      sortable: true,
      width: '120px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{row.entryCount}</span>
      ),
    },
    {
      key: 'updatedAt',
      header: t('notebook.updatedAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.updatedAt)}</span>
      ),
    },
  ];
}

// ─── Notebook Card Config ───

export function getNotebookCardConfig(t: TFunction): CardConfig<Notebook> {
  return {
    titleField: 'name',
    descriptionField: 'description',
    infoFields: [
      {
        key: 'entryCount',
        label: t('notebook.entryCount'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">
            {row.entryCount} {t('notebook.entries')}
          </span>
        ),
      },
      {
        key: 'updatedAt',
        label: t('notebook.updatedAt'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">
            {new Date(row.updatedAt).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
            })}
          </span>
        ),
      },
    ],
  };
}

// ─── Notebook Stats ───

export function computeNotebookStats(data: Notebook[], t: TFunction): StatItem[] {
  const total = data.length;
  const totalEntries = data.reduce((sum, nb) => sum + (nb.entryCount ?? 0), 0);

  return [
    { label: t('notebook.stats.notebooks'), value: total },
    { label: t('notebook.stats.entries'), value: totalEntries },
  ];
}

// ─── Entry Columns ───

export function getEntryColumns(_data: NotebookEntry[], t: TFunction): ColumnDef<NotebookEntry>[] {
  return [
    {
      key: 'title',
      header: t('notebook.entry.title'),
      sortable: true,
      render: (_value, row) => <span className="truncate font-medium">{row.title}</span>,
    },
    {
      key: 'entryDate',
      header: t('notebook.entry.entryDate'),
      sortable: true,
      width: '120px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.entryDate)}</span>
      ),
    },
    {
      key: 'tags',
      header: t('notebook.entry.tags'),
      width: '200px',
      render: (_value, row) => {
        const tags = row.tags;
        if (!tags?.length) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="flex flex-wrap items-center gap-1">
            {tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" size="sm">
                {tag}
              </Badge>
            ))}
            {tags.length > 3 && (
              <span className="text-xs text-muted-foreground">+{tags.length - 3}</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'updatedAt',
      header: t('notebook.entry.updatedAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.updatedAt)}</span>
      ),
    },
  ];
}

// ─── Entry Card Config ───

export function getEntryCardConfig(t: TFunction): CardConfig<NotebookEntry> {
  return {
    titleField: 'title',
    descriptionField: 'content',
    descriptionLabel: t('notebook.entry.content'),
    infoFields: [
      {
        key: 'entryDate',
        label: t('notebook.entry.entryDate'),
        render: (_value, row) => (
          <span className="text-xs text-muted-foreground">
            {new Date(row.entryDate).toLocaleDateString(undefined, {
              day: '2-digit',
              month: 'short',
            })}
          </span>
        ),
      },
      {
        key: 'tags',
        label: t('notebook.entry.tags'),
        render: (_value, row) => {
          const tags = row.tags;
          if (!tags?.length) return <span className="text-xs text-muted-foreground">—</span>;
          return (
            <div className="flex items-center gap-1">
              <Tag className="h-3 w-3 shrink-0 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{tags.length}</span>
            </div>
          );
        },
      },
    ],
  };
}
