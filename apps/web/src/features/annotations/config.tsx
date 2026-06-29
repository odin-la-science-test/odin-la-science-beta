import type { TFunction } from 'i18next';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig } from '@/components/modules/types';
import { formatDate } from '@/lib/format';

import type { Annotation } from './types';
import { ANNOTATION_COLORS, getAnnotationColorDotClass, getAnnotationColorLabelKey } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATIONS CONFIG - Module configuration for collection layout
// ═══════════════════════════════════════════════════════════════════════════

// ─── Table Columns ───

export function getAnnotationColumns(_data: Annotation[], t: TFunction): ColumnDef<Annotation>[] {
  return [
    {
      key: 'content',
      header: t('annotations.content'),
      sortable: true,
      render: (_value, row) => {
        const text = row.content;
        const truncated = text.length > 80 ? `${text.slice(0, 80)}...` : text;
        return <span className="truncate text-sm">{truncated}</span>;
      },
    },
    {
      key: 'entityType',
      header: t('annotations.entityType'),
      sortable: true,
      width: '130px',
      render: (_value, row) => (
        <Badge variant="outline" size="sm">
          {row.entityType}
        </Badge>
      ),
    },
    {
      key: 'color',
      header: t('annotations.color.label'),
      width: '100px',
      render: (_value, row) => (
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${getAnnotationColorDotClass(row.color)}`}
          />
          <span className="text-sm text-muted-foreground">
            {t(getAnnotationColorLabelKey(row.color))}
          </span>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: t('contacts.createdAt'),
      sortable: true,
      width: '110px',
      render: (_value, row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
  ];
}

// ─── Filter Configuration ───

export function getAnnotationFilters(t: TFunction): FilterConfig[] {
  return [
    {
      key: 'color',
      label: t('annotations.color.label'),
      type: 'select',
      options: ANNOTATION_COLORS.map((color) => ({
        value: color,
        label: t(getAnnotationColorLabelKey(color)),
      })),
    },
  ];
}

// ─── Export Columns ───

export function getAnnotationExportColumns(
  _data: Annotation[],
  t: TFunction,
): { key: keyof Annotation; header: string }[] {
  return [
    { key: 'id', header: t('common.id') },
    { key: 'content', header: t('annotations.content') },
    { key: 'entityType', header: t('annotations.entityType') },
    { key: 'entityId', header: t('annotations.entityId') },
    { key: 'color', header: t('annotations.color.label') },
    { key: 'createdAt', header: t('contacts.createdAt') },
  ];
}

// ─── Card Configuration ───

export function getAnnotationCardConfig(t: TFunction): CardConfig<Annotation> {
  return {
    titleField: 'content',
    badges: [
      {
        key: 'color',
        render: (_value, row) => (
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${getAnnotationColorDotClass(row.color)}`}
          />
        ),
      },
    ],
    descriptionField: 'entityType',
    descriptionLabel: t('annotations.entityType'),
    infoFields: [
      {
        key: 'entityType',
        label: t('annotations.entityType'),
        render: (_value, row) => {
          if (!row.entityType) return <span className="text-xs text-muted-foreground">—</span>;
          return (
            <Badge variant="outline" size="sm">
              {row.entityType}
            </Badge>
          );
        },
      },
    ],
  };
}
