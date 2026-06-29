import type { TFunction } from 'i18next';
import { Flame, Sprout, Star } from 'lucide-react';

import { Badge, BooleanBadge, TooltipHeader } from '@/components/modules/shared';
import {
  addConfidenceExportColumn,
  filterConfidenceColumn,
} from '@/components/modules/shared/column-helper';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
// ═══════════════════════════════════════════════════════════════════════════
// MYCOLOGY CONFIG - Module configuration
// ═══════════════════════════════════════════════════════════════════════════
// Module accent color — re-exported from centralized accent map
import { MUNIN_PRIMARY } from '@/lib/accent-colors';
import { toDisplay } from '@/lib/to-display';

import type { Fungus, FungusCategory, FungusType } from './types';
import { FUNGUS_CATEGORY_BADGE_VARIANT, FUNGUS_TYPE_BADGE_VARIANT } from './types';

export const MYCOLOGY_ACCENT = MUNIN_PRIMARY;

// ─── Labels & Translations ───
export const getFungusTypeLabels = (t: TFunction): Record<FungusType, string> => ({
  LEVURES: t('mycology.yeasts'),
  MOISISSURES: t('mycology.molds'),
  CHAMPIGNONS_FILAMENTEUX: t('mycology.filamentous'),
});

export const getFungusCategoryLabels = (t: TFunction): Record<FungusCategory, string> => ({
  PATHOGENES: t('mycology.pathogens'),
  COMESTIBLES: t('mycology.edible'),
  TOXIQUES: t('mycology.toxic'),
  MEDICINAUX: t('mycology.medicinal'),
  FERMENTATION: t('mycology.fermentation'),
  CULTURE: t('mycology.culture'),
  DIAGNOSTIC: t('mycology.diagnostic'),
});

// ─── Table Columns ───
// Base columns function
const getBaseColumns = (t: TFunction): ColumnDef<Fungus>[] => {
  const fungusTypeLabels = getFungusTypeLabels(t);
  const fungusCategoryLabels = getFungusCategoryLabels(t);

  const columns: ColumnDef<Fungus>[] = [
    {
      key: 'species',
      header: t('scientific.species'),
      sortable: true,
      render: (_value, row) => (
        <div className="font-medium">
          <span className="italic">{row.species}</span>
        </div>
      ),
    },
    {
      key: 'type',
      header: t('scientific.type'),
      sortable: true,
      width: '130px',
      render: (_value, row) => {
        const type = row.type;
        if (!type) return null;
        const variant = FUNGUS_TYPE_BADGE_VARIANT[type] ?? 'filamentous';
        return (
          <Badge variant={variant} size="sm">
            {fungusTypeLabels[type]}
          </Badge>
        );
      },
    },
    {
      key: 'category',
      header: t('scientific.category'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const category = row.category;
        if (!category) return null;
        const variant = FUNGUS_CATEGORY_BADGE_VARIANT[category] ?? 'secondary';
        return (
          <Badge variant={variant} size="sm">
            {fungusCategoryLabels[category]}
          </Badge>
        );
      },
    },
    {
      key: 'aerobic',
      header: (
        <TooltipHeader shortLabel={t('mycology.aerobicShort')} fullLabel={t('mycology.aerobic')} />
      ),
      width: '60px',
      align: 'center',
      render: (_value, row) => <BooleanBadge value={row.aerobic} />,
    },
    {
      key: 'dimorphic',
      header: (
        <TooltipHeader
          shortLabel={t('mycology.dimorphicShort')}
          fullLabel={t('mycology.dimorphic')}
        />
      ),
      width: '60px',
      align: 'center',
      render: (_value, row) => <BooleanBadge value={row.dimorphic} />,
    },
    {
      key: 'encapsulated',
      header: (
        <TooltipHeader
          shortLabel={t('mycology.encapsulatedShort')}
          fullLabel={t('mycology.encapsulated')}
        />
      ),
      width: '60px',
      align: 'center',
      render: (_value, row) => <BooleanBadge value={row.encapsulated} />,
    },
    {
      key: 'melaninProducer',
      header: (
        <TooltipHeader
          shortLabel={t('mycology.melaninShort')}
          fullLabel={t('mycology.melaninProducer')}
        />
      ),
      width: '60px',
      align: 'center',
      render: (_value, row) => <BooleanBadge value={row.melaninProducer} />,
    },
    {
      key: 'pathogenicity',
      header: t('scientific.pathogenicity'),
      sortable: true,
      render: (_value, row) => {
        if (!row.pathogenicity) return <span className="text-muted-foreground">—</span>;
        return <span className="text-sm">{row.pathogenicity}</span>;
      },
    },
  ];

  return columns;
};

// ─── Filter Configuration ───
export const getFungiFilters = (t: TFunction): FilterConfig[] => [
  {
    key: '_favorite',
    label: t('common.favorites'),
    type: 'favorite',
    icon: Star,
  },
  {
    key: 'type',
    label: t('scientific.type'),
    type: 'select',
    icon: Sprout,
    options: [
      { value: 'LEVURES', label: t('mycology.yeasts') },
      { value: 'MOISISSURES', label: t('mycology.molds') },
      { value: 'CHAMPIGNONS_FILAMENTEUX', label: t('mycology.filamentous') },
    ],
  },
  {
    key: 'category',
    label: t('scientific.category'),
    type: 'select',
    icon: Flame,
    options: [
      { value: 'PATHOGENES', label: t('mycology.pathogens') },
      { value: 'COMESTIBLES', label: t('mycology.edible') },
      { value: 'TOXIQUES', label: t('mycology.toxic') },
      { value: 'MEDICINAUX', label: t('mycology.medicinal') },
    ],
  },
  {
    key: 'aerobic',
    label: t('mycology.aerobic'),
    type: 'boolean',
  },
  {
    key: 'dimorphic',
    label: t('mycology.dimorphic'),
    type: 'boolean',
  },
  {
    key: 'encapsulated',
    label: t('mycology.encapsulated'),
    type: 'boolean',
  },
  {
    key: 'melaninProducer',
    label: t('mycology.melaninProducer'),
    type: 'boolean',
  },
];

// ─── Stats Computation ───
export function computeFungiStats(fungi: Fungus[], t: TFunction): StatItem[] {
  const total = fungi.length;

  const byType = fungi.reduce<Record<string, number>>((acc, f) => {
    if (f.type) acc[f.type] = (acc[f.type] ?? 0) + 1;
    return acc;
  }, {});

  const pathogenic = fungi.filter((f) => f.category === 'PATHOGENES').length;

  return [
    {
      label: t('common.total'),
      value: total,
    },
    {
      label: t('mycology.yeasts'),
      value: byType.LEVURES ?? 0,
    },
    {
      label: t('mycology.molds'),
      value: byType.MOISISSURES ?? 0,
    },
    {
      label: t('mycology.pathogens'),
      value: pathogenic,
    },
  ];
}

// Get columns with or without confidence score based on data
export function getFungiColumns(data: Fungus[], t: TFunction): ColumnDef<Fungus>[] {
  return filterConfidenceColumn(getBaseColumns(t), data);
}

// ─── Export Configuration ───
export function getFungiExportColumns(
  data: Fungus[],
  t: TFunction,
): { key: keyof Fungus; header: string }[] {
  const baseColumns: { key: keyof Fungus; header: string }[] = [
    { key: 'id', header: t('common.id') },
    { key: 'species', header: t('scientific.species') },
    { key: 'type', header: t('scientific.type') },
    { key: 'category', header: t('scientific.category') },
    { key: 'morphology', header: t('scientific.morphology.label') },
    { key: 'aerobic', header: t('mycology.aerobic') },
    { key: 'dimorphic', header: t('mycology.dimorphic') },
    { key: 'encapsulated', header: t('mycology.encapsulated') },
    { key: 'melaninProducer', header: t('mycology.melaninProducer') },
    { key: 'pathogenicity', header: t('scientific.pathogenicity') },
    { key: 'habitat', header: t('scientific.habitat') },
    { key: 'optimalTemperature', header: t('scientific.optimalTemperature') },
    { key: 'maximalTemperature', header: t('scientific.maximalTemperature') },
    { key: 'cultureMedium', header: t('scientific.cultureMedium') },
    { key: 'reproduction', header: t('scientific.reproduction') },
    { key: 'metabolism', header: t('scientific.metabolism') },
    { key: 'applications', header: t('scientific.applications') },
    { key: 'apiCodes', header: t('scientific.apiCode') },
    { key: 'description', header: t('common.description') },
  ];

  return addConfidenceExportColumn(baseColumns, data, t('common.confidenceScorePercent'));
}

// ─── Card Configuration ───
export function getFungiCardConfig(t: TFunction): CardConfig<Fungus> {
  const fungusTypeLabels = getFungusTypeLabels(t);
  const fungusCategoryLabels = getFungusCategoryLabels(t);

  return {
    titleField: 'species',
    badges: [
      {
        key: 'type',
        label: t('scientific.type'),
        render: (_value, row) => {
          const type = row.type;
          if (!type) return null;
          const variant = FUNGUS_TYPE_BADGE_VARIANT[type] ?? 'filamentous';
          return (
            <Badge variant={variant} size="sm">
              {fungusTypeLabels[type]}
            </Badge>
          );
        },
      },
      {
        key: 'category',
        label: t('scientific.category'),
        render: (_value, row) => {
          const category = row.category;
          if (!category) return null;
          const variant = FUNGUS_CATEGORY_BADGE_VARIANT[category] ?? 'secondary';
          return (
            <Badge variant={variant} size="sm">
              {fungusCategoryLabels[category]}
            </Badge>
          );
        },
      },
    ],
    descriptionField: 'description',
    descriptionLabel: t('common.description'),
    infoFields: [
      {
        key: 'aerobic',
        label: t('mycology.aerobicShort'),
        fullLabel: t('mycology.aerobic'),
        render: (_value, row) => <BooleanBadge value={row.aerobic} />,
      },
      {
        key: 'dimorphic',
        label: t('mycology.dimorphicShort'),
        fullLabel: t('mycology.dimorphic'),
        render: (_value, row) => <BooleanBadge value={row.dimorphic} />,
      },
      {
        key: 'optimalTemperature',
        label: t('scientific.optimalTemperatureShort'),
        fullLabel: t('scientific.optimalTemperature'),
        render: (value) => (value ? `${toDisplay(value)}°C` : '—'),
      },
    ],
  };
}
