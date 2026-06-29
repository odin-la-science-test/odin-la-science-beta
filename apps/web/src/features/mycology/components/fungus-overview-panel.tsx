import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { DistributionSegment } from '@/components/modules/shared';
import {
  Badge,
  BiochemBar,
  DistributionBar,
  OverviewSection,
  OverviewSeparator,
  pct,
  StatPill,
} from '@/components/modules/shared';

import { getFungusCategoryLabels, getFungusTypeLabels } from '../config';
import { useFungi } from '../hooks';
import type { FungusCategory, FungusType } from '../types';
import { FUNGUS_CATEGORY_BADGE_VARIANT, FUNGUS_TYPE_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// FUNGUS OVERVIEW PANEL — Contextual bottom panel tab for Mycology
//
// Renders a live summary of the loaded fungi dataset:
//   • Type distribution (Yeasts / Molds / Filamentous)
//   • Category breakdown
//   • Boolean characteristics (aerobic, dimorphic, etc.)
//   • Clinical indicators (hosts, toxins, allergens)
//   • Biochemical profile (metabolites, enzymes, substrates)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Segment colors per FungusType ───────────────────────────────────────

const FUNGUS_TYPE_KEYS: FungusType[] = ['LEVURES', 'MOISISSURES', 'CHAMPIGNONS_FILAMENTEUX'];

const TYPE_SEGMENTS: Record<FungusType, { className: string; labelClassName: string }> = {
  LEVURES: {
    className: 'bg-purple-100 dark:bg-purple-500/25',
    labelClassName: 'text-purple-700 dark:text-purple-200',
  },
  MOISISSURES: {
    className: 'bg-teal-100 dark:bg-teal-500/25',
    labelClassName: 'text-teal-700 dark:text-teal-200',
  },
  CHAMPIGNONS_FILAMENTEUX: {
    className: 'bg-sky-100 dark:bg-sky-500/25',
    labelClassName: 'text-sky-700 dark:text-sky-200',
  },
};

const FUNGUS_CATEGORY_KEYS: FungusCategory[] = [
  'PATHOGENES',
  'TOXIQUES',
  'MEDICINAUX',
  'COMESTIBLES',
  'FERMENTATION',
  'CULTURE',
  'DIAGNOSTIC',
];

export function FungusOverviewPanel() {
  const { t } = useTranslation();
  const { data: fungi = [], isLoading } = useFungi();

  const stats = useMemo(() => {
    if (fungi.length === 0) return null;

    const total = fungi.length;

    // Type distribution
    const typeCounts: Record<FungusType, number> = {
      LEVURES: 0,
      MOISISSURES: 0,
      CHAMPIGNONS_FILAMENTEUX: 0,
    };
    fungi.forEach((f) => {
      if (f.type) typeCounts[f.type]++;
    });

    // Category breakdown
    const categoryCounts: Partial<Record<FungusCategory, number>> = {};
    fungi.forEach((f) => {
      if (f.category) categoryCounts[f.category] = (categoryCounts[f.category] ?? 0) + 1;
    });

    // Boolean characteristics
    const aerobic = fungi.filter((f) => f.aerobic === true).length;
    const dimorphic = fungi.filter((f) => f.dimorphic === true).length;
    const encapsulated = fungi.filter((f) => f.encapsulated === true).length;
    const melanin = fungi.filter((f) => f.melaninProducer === true).length;

    // Clinical
    const withHosts = fungi.filter((f) => f.hosts && f.hosts.length > 0).length;
    const withToxins = fungi.filter((f) => f.toxins).length;
    const withAllergens = fungi.filter((f) => f.allergens).length;

    // Biochemical (% having at least one entry)
    const withMetabolites = fungi.filter(
      (f) => f.secondaryMetabolites && f.secondaryMetabolites.length > 0,
    ).length;
    const withEnzymes = fungi.filter((f) => f.enzymes && f.enzymes.length > 0).length;
    const withSubstrates = fungi.filter(
      (f) => f.degradableSubstrates && f.degradableSubstrates.length > 0,
    ).length;

    return {
      total,
      typeCounts,
      categoryCounts,
      aerobic,
      dimorphic,
      encapsulated,
      melanin,
      withHosts,
      withToxins,
      withAllergens,
      biochemPcts: {
        metabolites: pct(withMetabolites, total),
        enzymes: pct(withEnzymes, total),
        substrates: pct(withSubstrates, total),
      },
    };
  }, [fungi]);

  // ── Loading state ──
  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          {t('common.loading')}
        </div>
      </div>
    );
  }

  // ── Empty state ──
  if (!stats) {
    return (
      <div className="flex h-full items-center justify-center text-xs text-muted-foreground/60">
        {t('bottomPanel.fungusOverview.noData')}
      </div>
    );
  }

  const {
    total,
    typeCounts,
    categoryCounts,
    aerobic,
    dimorphic,
    encapsulated,
    melanin,
    withHosts,
    withToxins,
    withAllergens,
    biochemPcts,
  } = stats;

  const typeLabels = getFungusTypeLabels(t);
  const categoryLabels = getFungusCategoryLabels(t);

  const typeSegments: DistributionSegment[] = FUNGUS_TYPE_KEYS.map((type) => ({
    key: type,
    count: typeCounts[type],
    percentage: pct(typeCounts[type], total),
    ...TYPE_SEGMENTS[type],
  }));

  return (
    <div className="h-full overflow-x-hidden overflow-y-auto">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3 px-4 py-3">
        {/* ── Section 1: Type distribution ── */}
        <OverviewSection
          title={t('bottomPanel.fungusOverview.typeDistribution')}
          subtitle={`n=${total}`}
        >
          <DistributionBar segments={typeSegments} />

          {/* Type legend */}
          <div className="flex flex-wrap items-center gap-1.5">
            {FUNGUS_TYPE_KEYS.map((type) => ({ type, count: typeCounts[type] }))
              .filter(({ count }) => count > 0)
              .map(({ type, count }) => {
                const variant = FUNGUS_TYPE_BADGE_VARIANT[type] ?? 'filamentous';
                return (
                  <Badge key={type} variant={variant} size="sm">
                    {typeLabels[type]} {count}
                  </Badge>
                );
              })}
          </div>

          {/* Category chips */}
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            {FUNGUS_CATEGORY_KEYS.map((cat) => ({ cat, count: categoryCounts[cat] ?? 0 }))
              .filter(({ count }) => count > 0)
              .sort((a, b) => b.count - a.count)
              .map(({ cat, count }) => (
                <Badge key={cat} variant={FUNGUS_CATEGORY_BADGE_VARIANT[cat]} size="sm">
                  {categoryLabels[cat]} {count}
                </Badge>
              ))}
          </div>
        </OverviewSection>

        <OverviewSeparator />

        {/* ── Section 2: Characteristics ── */}
        <OverviewSection title={t('bottomPanel.fungusOverview.characteristics')}>
          <div className="flex flex-wrap items-start gap-2">
            <StatPill
              label={t('mycology.aerobicShort')}
              value={aerobic}
              sub={`${pct(aerobic, total)}%`}
            />
            <StatPill
              label={t('mycology.dimorphicShort')}
              value={dimorphic}
              sub={`${pct(dimorphic, total)}%`}
              variant={dimorphic > 0 ? 'warning' : 'default'}
            />
            <StatPill
              label={t('mycology.encapsulatedShort')}
              value={encapsulated}
              sub={`${pct(encapsulated, total)}%`}
              variant={encapsulated > 0 ? 'destructive' : 'default'}
            />
            <StatPill
              label={t('mycology.melaninShort')}
              value={melanin}
              sub={`${pct(melanin, total)}%`}
            />
          </div>
        </OverviewSection>

        <OverviewSeparator />

        {/* ── Section 3: Clinical profile ── */}
        <OverviewSection title={t('bottomPanel.fungusOverview.clinicalProfile')}>
          <div className="flex flex-wrap items-start gap-2">
            <StatPill
              label={t('bottomPanel.fungusOverview.hosts')}
              value={withHosts}
              sub={`${pct(withHosts, total)}%`}
              variant={withHosts > 0 ? 'warning' : 'default'}
            />
            <StatPill
              label={t('bottomPanel.fungusOverview.toxins')}
              value={withToxins}
              sub={`${pct(withToxins, total)}%`}
              variant={withToxins > 0 ? 'destructive' : 'default'}
            />
            <StatPill
              label={t('bottomPanel.fungusOverview.allergens')}
              value={withAllergens}
              sub={`${pct(withAllergens, total)}%`}
              variant={withAllergens > 0 ? 'warning' : 'default'}
            />
          </div>
        </OverviewSection>

        <OverviewSeparator />

        {/* ── Section 4: Biochemical profile ── */}
        <OverviewSection title={t('bottomPanel.fungusOverview.biochemProfile')}>
          <div className="flex items-end gap-2">
            <BiochemBar
              label={t('bottomPanel.fungusOverview.metabolitesShort')}
              fullLabel={t('bottomPanel.fungusOverview.metabolites')}
              percentage={biochemPcts.metabolites}
            />
            <BiochemBar
              label={t('bottomPanel.fungusOverview.enzymesShort')}
              fullLabel={t('bottomPanel.fungusOverview.enzymes')}
              percentage={biochemPcts.enzymes}
            />
            <BiochemBar
              label={t('bottomPanel.fungusOverview.substratesShort')}
              fullLabel={t('bottomPanel.fungusOverview.substrates')}
              percentage={biochemPcts.substrates}
            />
          </div>
        </OverviewSection>
      </div>
    </div>
  );
}
