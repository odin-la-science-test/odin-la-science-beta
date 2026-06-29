import type { TFunction } from 'i18next';
import { Pin, Tag } from 'lucide-react';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';

import type { Note } from './types';
import { NOTE_COLOR_DOT_CLASSES, noteColorLabel } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// NOTES CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// Keyed by the UPPERCASE NoteColor contract values (NoteDto.color = 'BLUE'…),
// not lowercase — otherwise the badge lookup and the color filter (strict
// equality) never match (#277).
const COLOR_CLASSES: Record<string, string> = {
  BLUE: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  RED: 'bg-red-500/10 text-red-500 border-red-500/20',
  GREEN: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  YELLOW: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  PURPLE: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  ORANGE: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
};

// ─── Table Columns ───

export function getNoteColumns(_data: Note[], t: TFunction): ColumnDef<Note>[] {
  return [
    {
      key: 'title',
      header: t('notes.titleLabel'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center gap-2">
          {row.color && (
            <div className={`h-2 w-2 shrink-0 rounded-full ${NOTE_COLOR_DOT_CLASSES[row.color]}`} />
          )}
          <span className="truncate font-medium">{row.title}</span>
          {row.pinned && (
            <Pin className="h-3 w-3 shrink-0 text-[var(--module-accent)]" fill="currentColor" />
          )}
        </div>
      ),
    },
    {
      key: 'tags',
      header: t('notes.tags'),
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
      key: 'color',
      header: t('notes.color'),
      width: '100px',
      render: (_value, row) => {
        if (!row.color) return <span className="text-muted-foreground">—</span>;
        const classes = COLOR_CLASSES[row.color] ?? '';
        return (
          <Badge className={`border text-[11px] ${classes}`} size="sm">
            {noteColorLabel(row.color, t)}
          </Badge>
        );
      },
    },
    {
      key: 'updatedAt',
      header: t('notes.updatedAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.updatedAt).toLocaleDateString(undefined, {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];
}

// ─── Filter Configuration ───

export function getNoteFilters(t: TFunction): FilterConfig[] {
  return [
    {
      key: 'pinned',
      label: t('notes.pinned'),
      type: 'boolean',
      icon: Pin,
    },
    {
      key: 'color',
      label: t('notes.color'),
      type: 'select',
      options: [
        { value: 'BLUE', label: t('notes.colors.blue') },
        { value: 'RED', label: t('notes.colors.red') },
        { value: 'GREEN', label: t('notes.colors.green') },
        { value: 'YELLOW', label: t('notes.colors.yellow') },
        { value: 'PURPLE', label: t('notes.colors.purple') },
        { value: 'ORANGE', label: t('notes.colors.orange') },
      ],
    },
  ];
}

// ─── Stats Computation ───

export function computeNoteStats(data: Note[], t: TFunction): StatItem[] {
  const total = data.length;
  const pinned = data.filter((n) => n.pinned).length;
  const withTags = data.filter((n) => n.tags.length > 0).length;

  return [
    { label: t('common.total'), value: total },
    { label: t('notes.pinned'), value: pinned },
    { label: t('notes.withTags'), value: withTags },
  ];
}

// ─── Export Columns ───

export function getNoteExportColumns(
  _data: Note[],
  t: TFunction,
): { key: keyof Note; header: string }[] {
  return [
    { key: 'id', header: t('common.id') },
    { key: 'title', header: t('notes.titleLabel') },
    { key: 'content', header: t('notes.content') },
    { key: 'color', header: t('notes.color') },
    { key: 'pinned', header: t('notes.pinned') },
    { key: 'tags', header: t('notes.tags') },
    { key: 'createdAt', header: t('notes.createdAt') },
    { key: 'updatedAt', header: t('notes.updatedAt') },
  ];
}

// ─── Card Configuration ───

export function getNoteCardConfig(t: TFunction): CardConfig<Note> {
  return {
    titleField: 'title',
    badges: [
      {
        key: 'pinned',
        render: (value) => {
          if (!value) return null;
          return <Pin className="h-3 w-3 text-[var(--module-accent)]" fill="currentColor" />;
        },
      },
      {
        key: 'color',
        render: (_value, row) => {
          if (!row.color) return null;
          const classes = COLOR_CLASSES[row.color] ?? '';
          return (
            <Badge className={`border text-[10px] ${classes}`} size="sm">
              {noteColorLabel(row.color, t)}
            </Badge>
          );
        },
      },
    ],
    descriptionField: 'content',
    descriptionLabel: t('notes.content'),
    infoFields: [
      {
        key: 'tags',
        label: t('notes.tags'),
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
      {
        key: 'updatedAt',
        label: t('notes.updatedAt'),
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
