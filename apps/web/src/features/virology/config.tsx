import type { TFunction } from 'i18next';
import { Dna, Star } from 'lucide-react';

import { Badge } from '@/components/modules/shared';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
// ═══════════════════════════════════════════════════════════════════════════
// VIROLOGY CONFIG — Module configuration (AgDR-LOCAL-0044)
// ═══════════════════════════════════════════════════════════════════════════
// Module accent color — re-exported from centralized accent map
import { MUNIN_PRIMARY } from '@/lib/accent-colors';

import type { GenomeComposition, ViralStrain } from './types';
import { GENOME_COMPOSITION_BADGE_VARIANT } from './types';

export const VIROLOGY_ACCENT = MUNIN_PRIMARY;

// ─── Labels ───
// Baltimore genome-group enum → translatable label. Helper with an exhaustive
// switch (CONVENTIONS.md § i18n type safety — never interpolate i18n keys).
export function genomeCompositionLabel(
  composition: GenomeComposition | null | undefined,
  t: TFunction,
): string {
  switch (composition) {
    case 'DS_DNA':
      return t('virology.genome.dsDna');
    case 'SS_DNA':
      return t('virology.genome.ssDna');
    case 'DS_RNA':
      return t('virology.genome.dsRna');
    case 'SS_RNA_POSITIVE':
      return t('virology.genome.ssRnaPositive');
    case 'SS_RNA_NEGATIVE':
      return t('virology.genome.ssRnaNegative');
    case 'SS_RNA_RT':
      return t('virology.genome.ssRnaRt');
    case 'DS_DNA_RT':
      return t('virology.genome.dsDnaRt');
    default:
      return '';
  }
}

const GENOME_OPTIONS: readonly GenomeComposition[] = [
  'DS_DNA',
  'SS_DNA',
  'DS_RNA',
  'SS_RNA_POSITIVE',
  'SS_RNA_NEGATIVE',
  'SS_RNA_RT',
  'DS_DNA_RT',
];

// ─── Shared cell renderers (kept small to satisfy max-lines-per-function) ───
function renderGenomeBadge(composition: GenomeComposition | null | undefined, t: TFunction) {
  if (!composition) return null;
  return (
    <Badge variant={GENOME_COMPOSITION_BADGE_VARIANT[composition] ?? 'outline'} size="sm">
      {genomeCompositionLabel(composition, t)}
    </Badge>
  );
}

function renderNameCell(row: ViralStrain) {
  return (
    <div className="flex min-w-0 items-center font-medium">
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="truncate italic">{row.scientificName}</span>
        </TooltipTrigger>
        <TooltipContent side="top">{row.scientificName}</TooltipContent>
      </Tooltip>
      {row.strainName && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="ml-2 max-w-[150px] shrink-0 truncate text-xs text-muted-foreground">
              {row.strainName}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top">{row.strainName}</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

function renderHostCell(row: ViralStrain) {
  return row.hostRange && row.hostRange.length > 0 ? (
    <span className="truncate text-sm">{row.hostRange.join(', ')}</span>
  ) : (
    <span className="text-muted-foreground">—</span>
  );
}

// ─── Table Columns ───
export function getViralStrainColumns(
  _data: ViralStrain[],
  t: TFunction,
): ColumnDef<ViralStrain>[] {
  return [
    {
      key: 'scientificName',
      header: t('scientific.species'),
      sortable: true,
      render: (_value, row) => renderNameCell(row),
    },
    {
      key: 'family',
      header: t('virology.family'),
      sortable: true,
      width: '160px',
      render: (_value, row) => (row.family ? <span className="truncate">{row.family}</span> : null),
    },
    {
      key: 'genomeComposition',
      header: t('virology.genomeComposition'),
      sortable: true,
      width: '150px',
      render: (_value, row) => renderGenomeBadge(row.genomeComposition, t),
    },
    {
      key: 'hostRange',
      header: t('virology.host'),
      width: '160px',
      render: (_value, row) => renderHostCell(row),
    },
    {
      key: 'segmentCount',
      header: t('virology.segments'),
      sortable: true,
      width: '90px',
      align: 'center',
      render: (_value, row) =>
        row.segmentCount != null ? (
          <Badge variant="secondary" size="sm">
            {row.segmentCount}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];
}

// ─── Filter Configuration ───
export const getViralStrainFilters = (t: TFunction): FilterConfig[] => [
  {
    key: '_favorite',
    label: t('common.favorites'),
    type: 'favorite',
    icon: Star,
  },
  {
    key: 'genomeComposition',
    label: t('virology.genomeComposition'),
    type: 'select',
    icon: Dna,
    options: GENOME_OPTIONS.map((value) => ({
      value,
      label: genomeCompositionLabel(value, t),
    })),
  },
];

// ─── Stats Computation ───
export function computeViralStrainStats(data: ViralStrain[], t: TFunction): StatItem[] {
  const total = data.length;
  const dnaViruses = data.filter((s) => s.genomeComposition?.includes('DNA')).length;
  const rnaViruses = data.filter((s) => s.genomeComposition?.includes('RNA')).length;
  const segmented = data.filter((s) => (s.segmentCount ?? 1) > 1).length;

  return [
    { label: t('common.total'), value: total },
    { label: t('virology.dnaViruses'), value: dnaViruses, color: 'default' },
    { label: t('virology.rnaViruses'), value: rnaViruses, color: 'default' },
    { label: t('virology.segmented'), value: segmented, color: 'default' },
  ];
}

// ─── Export Configuration ───
export function getViralStrainExportColumns(
  _data: ViralStrain[],
  t: TFunction,
): { key: keyof ViralStrain; header: string }[] {
  return [
    { key: 'id', header: t('common.id') },
    { key: 'scientificName', header: t('scientific.species') },
    { key: 'strainName', header: t('scientific.strain') },
    { key: 'family', header: t('virology.family') },
    { key: 'genomeComposition', header: t('virology.genomeComposition') },
    { key: 'hostRange', header: t('virology.host') },
    { key: 'vector', header: t('virology.vector') },
    { key: 'segmentCount', header: t('virology.segments') },
    { key: 'genbankAccessions', header: t('virology.genbankAccessions') },
    { key: 'pdbStructureIds', header: t('virology.pdbStructures') },
    { key: 'uniprotAccessions', header: t('virology.uniprotAccessions') },
  ];
}

// ─── Card Configuration ───
export function getViralStrainCardConfig(t: TFunction): CardConfig<ViralStrain> {
  return {
    titleField: 'scientificName',
    subtitleField: 'strainName',
    badges: [
      {
        key: 'genomeComposition',
        label: t('virology.genomeComposition'),
        render: (_value, row) => renderGenomeBadge(row.genomeComposition, t),
      },
    ],
    descriptionField: 'family',
    descriptionLabel: t('virology.family'),
    infoFields: [
      {
        key: 'segmentCount',
        label: t('virology.segmentsShort'),
        fullLabel: t('virology.segments'),
        render: (_value, row) => (row.segmentCount != null ? String(row.segmentCount) : '—'),
      },
      {
        key: 'vector',
        label: t('virology.vectorShort'),
        fullLabel: t('virology.vector'),
        render: (_value, row) => row.vector ?? '—',
      },
    ],
  };
}
