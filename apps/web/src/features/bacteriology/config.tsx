import type { TFunction } from 'i18next';
import { FlaskConical, Microscope, Star } from 'lucide-react';

import { Badge, BooleanBadge, TooltipHeader } from '@/components/modules/shared';
import {
  addConfidenceExportColumn,
  filterConfidenceColumn,
} from '@/components/modules/shared/column-helper';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
// ═══════════════════════════════════════════════════════════════════════════
// BACTERIOLOGY CONFIG - Module configuration
// ═══════════════════════════════════════════════════════════════════════════
// Module accent color — re-exported from centralized accent map
import { MUNIN_PRIMARY } from '@/lib/accent-colors';

import type { BacterialMorphology, Bacterium, GramStatus } from './types';

export const BACTERIOLOGY_ACCENT = MUNIN_PRIMARY;

// ─── Labels & Translations ───
// These maps use non-translatable keys (enums) to return translatable keys/strings
// For DRY principle, we use translation keys directly in components

export const getGramLabels = (t: TFunction): Record<GramStatus, string> => ({
  POSITIVE: t('scientific.gramPositive'),
  NEGATIVE: t('scientific.gramNegative'),
  VARIABLE: t('scientific.gramVariable'),
});

export const getMorphoLabels = (t: TFunction): Record<BacterialMorphology, string> => ({
  COCCI: t('scientific.morphology.cocci'),
  BACILLI: t('scientific.morphology.bacilli'),
  SPIRAL: t('scientific.morphology.spiral'),
  COCCOBACILLI: t('scientific.morphology.coccobacilli'),
});

// ─── Badge variant maps ───
const GRAM_VARIANT: Record<string, 'gramPositive' | 'gramNegative' | 'outline'> = {
  POSITIVE: 'gramPositive',
  NEGATIVE: 'gramNegative',
};

const MORPHO_VARIANT: Record<string, 'coccus' | 'bacillus' | 'spirochete'> = {
  COCCI: 'coccus',
  BACILLI: 'bacillus',
};

// ─── Table Columns ───
// Base columns function
const getBaseColumns = (t: TFunction): ColumnDef<Bacterium>[] => {
  const gramLabels = getGramLabels(t);
  const morphoLabels = getMorphoLabels(t);

  const columns: ColumnDef<Bacterium>[] = [
    {
      key: 'species',
      header: t('scientific.species'),
      sortable: true,
      render: (_value, row) => (
        <div className="flex min-w-0 items-center font-medium">
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate italic">{row.species}</span>
            </TooltipTrigger>
            <TooltipContent side="top">{row.species}</TooltipContent>
          </Tooltip>
          {row.strain && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="ml-2 max-w-[150px] shrink-0 truncate text-xs text-muted-foreground">
                  {row.strain}
                </span>
              </TooltipTrigger>
              <TooltipContent side="top">{row.strain}</TooltipContent>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      key: 'confidenceScore',
      header: t('bacteriology.confidence'),
      sortable: true,
      width: '90px',
      align: 'center',
      render: (_value, row) => {
        const score = row.confidenceScore;
        if (score === undefined) return null;

        // Color coding based on confidence level
        let variant: 'success' | 'warning' | 'secondary' = 'secondary';

        if (score >= 80) {
          variant = 'success';
        } else if (score >= 50) {
          variant = 'warning';
        }

        return (
          <Badge variant={variant} size="sm">
            {score}%
          </Badge>
        );
      },
    },
    {
      key: 'gram',
      header: t('scientific.gram'),
      sortable: true,
      width: '100px',
      render: (_value, row) => {
        const gram = row.gram;
        if (!gram) return null;
        const gramVariant = GRAM_VARIANT[gram] ?? 'outline';
        return (
          <Badge variant={gramVariant} size="sm">
            {gramLabels[gram]}
          </Badge>
        );
      },
    },
    {
      key: 'morpho',
      header: t('scientific.morphology.label'),
      sortable: true,
      width: '120px',
      render: (_value, row) => {
        const morpho = row.morpho;
        if (!morpho) return null;
        const variant = MORPHO_VARIANT[morpho] ?? 'spirochete';
        return (
          <Badge variant={variant} size="sm">
            {morphoLabels[morpho]}
          </Badge>
        );
      },
    },
    {
      key: 'catalase',
      header: (
        <TooltipHeader
          shortLabel={t('bacteriology.catalaseShort')}
          fullLabel={t('bacteriology.catalase')}
        />
      ),
      width: '60px',
      align: 'center',
      render: (_value, row) => <BooleanBadge value={row.catalase} />,
    },
    {
      key: 'oxydase',
      header: (
        <TooltipHeader
          shortLabel={t('bacteriology.oxydaseShort')}
          fullLabel={t('bacteriology.oxydase')}
        />
      ),
      width: '60px',
      align: 'center',
      render: (_value, row) => <BooleanBadge value={row.oxydase} />,
    },
    {
      key: 'pathogenicity',
      header: t('scientific.pathogenicity'),
      width: '140px',
      render: (_value, row) => {
        if (!row.pathogenicity) return <span className="text-muted-foreground">—</span>;
        const isPathogenic = row.pathogenicity.toLowerCase().includes('pathog');
        return (
          <Badge variant={isPathogenic ? 'warning' : 'secondary'} size="sm">
            {row.pathogenicity}
          </Badge>
        );
      },
    },
  ];

  return columns;
};

// ─── Filter Configuration ───
export const getBacteriaFilters = (t: TFunction): FilterConfig[] => [
  {
    key: '_favorite',
    label: t('common.favorites'),
    type: 'favorite',
    icon: Star,
  },
  {
    key: 'gram',
    label: t('scientific.gram'),
    type: 'select',
    icon: FlaskConical,
    options: [
      { value: 'POSITIVE', label: t('scientific.gramPositive') },
      { value: 'NEGATIVE', label: t('scientific.gramNegative') },
      { value: 'VARIABLE', label: t('scientific.gramVariable') },
    ],
  },
  {
    key: 'morphology',
    label: t('scientific.morphology.label'),
    type: 'select',
    icon: Microscope,
    options: [
      { value: 'COCCI', label: t('scientific.morphology.cocci') },
      { value: 'BACILLI', label: t('scientific.morphology.bacilli') },
      { value: 'SPIRAL', label: t('scientific.morphology.spiral') },
      { value: 'COCCOBACILLI', label: t('scientific.morphology.coccobacilli') },
    ],
  },
  {
    key: 'catalase',
    label: t('bacteriology.catalase'),
    type: 'boolean',
  },
  {
    key: 'oxydase',
    label: t('bacteriology.oxydase'),
    type: 'boolean',
  },
];

// ─── Stats Computation ───
export function computeBacteriaStats(data: Bacterium[], t: TFunction): StatItem[] {
  const total = data.length;
  const gramPositive = data.filter((b) => b.gram === 'POSITIVE').length;
  const gramNegative = data.filter((b) => b.gram === 'NEGATIVE').length;
  const withResistance = data.filter(
    (b) => b.resistanceGenes && b.resistanceGenes.length > 0,
  ).length;

  return [
    {
      label: t('common.total'),
      value: total,
    },
    {
      label: t('scientific.gramPositive'),
      value: gramPositive,
      color: 'default',
    },
    {
      label: t('scientific.gramNegative'),
      value: gramNegative,
      color: 'default',
    },
    {
      label: t('bacteriology.resistance'),
      value: withResistance,
      color: withResistance > 0 ? 'warning' : 'default',
    },
  ];
}

// Export default columns
export const bacteriaColumns = getBaseColumns;

// Get columns with or without confidence score based on data
export function getBacteriaColumns(data: Bacterium[], t: TFunction): ColumnDef<Bacterium>[] {
  return filterConfidenceColumn(getBaseColumns(t), data);
}

// ─── Export Configuration ───
export function getBacteriaExportColumns(
  data: Bacterium[],
  t: TFunction,
): { key: keyof Bacterium; header: string }[] {
  const baseColumns: { key: keyof Bacterium; header: string }[] = [
    { key: 'id', header: t('common.id') },
    { key: 'species', header: t('scientific.species') },
    { key: 'strain', header: t('scientific.strain') },
    { key: 'gram', header: t('scientific.gram') },
    { key: 'morpho', header: t('scientific.morphology.label') },
    { key: 'catalase', header: t('bacteriology.catalase') },
    { key: 'oxydase', header: t('bacteriology.oxydase') },
    { key: 'coagulase', header: t('bacteriology.coagulase') },
    { key: 'lactose', header: t('bacteriology.lactose') },
    { key: 'indole', header: t('bacteriology.indole') },
    { key: 'mannitol', header: t('bacteriology.mannitol') },
    { key: 'mobilite', header: t('bacteriology.mobility') },
    { key: 'hemolyse', header: t('scientific.hemolysis') },
    { key: 'pathogenicity', header: t('scientific.pathogenicity') },
    { key: 'habitat', header: t('scientific.habitat') },
    { key: 'genomeSize', header: t('scientific.genomeSize') },
    { key: 'mlst', header: t('scientific.mlst') },
    { key: 'maldiProfile', header: t('scientific.maldiProfile') },
    { key: 'apiCodes', header: t('scientific.apiCode') },
  ];

  return addConfidenceExportColumn(baseColumns, data, t('common.confidenceScorePercent'));
}

// ─── Card Configuration ───
export function getBacteriaCardConfig(t: TFunction): CardConfig<Bacterium> {
  const gramLabels = getGramLabels(t);
  const morphoLabels = getMorphoLabels(t);

  return {
    titleField: 'species',
    subtitleField: 'strain',
    badges: [
      {
        key: 'gram',
        label: t('scientific.gram'),
        render: (_value, row) => {
          const gram = row.gram;
          if (!gram) return null;
          const gramVariant = GRAM_VARIANT[gram] ?? 'outline';
          return (
            <Badge variant={gramVariant} size="sm">
              {gramLabels[gram]}
            </Badge>
          );
        },
      },
      {
        key: 'morpho',
        label: t('scientific.morphology.label'),
        render: (_value, row) => {
          const morpho = row.morpho;
          if (!morpho) return null;
          const variant = MORPHO_VARIANT[morpho] ?? 'spirochete';
          return (
            <Badge variant={variant} size="sm">
              {morphoLabels[morpho]}
            </Badge>
          );
        },
      },
      {
        key: 'pathogenicity',
        label: t('scientific.pathogenicity'),
        render: (_value, row) => {
          if (!row.pathogenicity) return null;
          const isPathogenic = row.pathogenicity.toLowerCase().includes('pathog');
          return (
            <Badge variant={isPathogenic ? 'warning' : 'secondary'} size="sm">
              {row.pathogenicity}
            </Badge>
          );
        },
      },
    ],
    descriptionField: 'habitat',
    descriptionLabel: t('scientific.habitat'),
    infoFields: [
      {
        key: 'catalase',
        label: t('bacteriology.catalaseShort'),
        fullLabel: t('bacteriology.catalase'),
        render: (_value, row) => <BooleanBadge value={row.catalase} />,
      },
      {
        key: 'oxydase',
        label: t('bacteriology.oxydaseShort'),
        fullLabel: t('bacteriology.oxydase'),
        render: (_value, row) => <BooleanBadge value={row.oxydase} />,
      },
      {
        key: 'genomeSize',
        label: t('scientific.genomeSizeShort'),
        fullLabel: t('scientific.genomeSize'),
        render: (_value, row) => (row.genomeSize ? `${row.genomeSize.toFixed(1)} Mb` : '—'),
      },
    ],
  };
}
