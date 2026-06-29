import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Dna,
  Fingerprint,
  FlaskConical,
  Microscope,
  Sprout,
  Thermometer,
} from 'lucide-react';

import {
  Badge,
  BooleanValueRow,
  DetailCodeList,
  DetailPanelContent,
  DetailRow,
  DetailSection,
  DetailTags,
} from '@/components/modules';

import { getFungusCategoryLabels, getFungusTypeLabels } from '../config';
import type { Fungus } from '../types';
import { FUNGUS_CATEGORY_BADGE_VARIANT, FUNGUS_TYPE_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// FUNGUS DETAIL - Detailed view of a fungus
// Renders content for CollectionLayout's detail portal
// ═══════════════════════════════════════════════════════════════════════════

interface FungusDetailProps {
  fungus: Fungus;
  onClose: () => void;
}

export function FungusDetail({ fungus }: Readonly<FungusDetailProps>) {
  const { t } = useTranslation();
  const fungusTypeLabels = getFungusTypeLabels(t);
  const fungusCategoryLabels = getFungusCategoryLabels(t);

  const categoryBadge = fungus.category ? (
    <Badge variant={FUNGUS_CATEGORY_BADGE_VARIANT[fungus.category] ?? 'secondary'}>
      {fungusCategoryLabels[fungus.category]}
    </Badge>
  ) : undefined;

  return (
    <DetailPanelContent
      title={fungus.species}
      subtitle={fungus.description ?? undefined}
      icon={Sprout}
      badge={categoryBadge}
    >
      <div className="space-y-6">
        {/* Classification */}
        <DetailSection title={t('scientific.classification')} icon={Microscope}>
          <DetailRow
            label={t('scientific.species')}
            value={<span className="italic">{fungus.species}</span>}
          />
          <DetailRow
            label={t('scientific.type')}
            value={
              fungus.type ? (
                <Badge variant={FUNGUS_TYPE_BADGE_VARIANT[fungus.type] ?? 'filamentous'}>
                  {fungusTypeLabels[fungus.type]}
                </Badge>
              ) : null
            }
          />
          <DetailRow
            label={t('scientific.category')}
            value={
              fungus.category ? (
                <Badge variant="secondary">{fungusCategoryLabels[fungus.category]}</Badge>
              ) : null
            }
          />
          <DetailRow label={t('scientific.morphology.label')} value={fungus.morphology} />
          <DetailRow label={t('scientific.reproduction')} value={fungus.reproduction} />
        </DetailSection>

        {/* Characteristics */}
        <DetailSection title={t('scientific.characteristics')} icon={FlaskConical}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <BooleanValueRow label={t('mycology.aerobic')} value={fungus.aerobic} />
            <BooleanValueRow label={t('mycology.dimorphic')} value={fungus.dimorphic} />
            <BooleanValueRow label={t('mycology.encapsulated')} value={fungus.encapsulated} />
            <BooleanValueRow label={t('mycology.melaninProducer')} value={fungus.melaninProducer} />
          </div>
        </DetailSection>

        {/* Growth Conditions */}
        {[fungus.optimalTemperature, fungus.maximalTemperature, fungus.cultureMedium].some(
          Boolean,
        ) && (
          <DetailSection title={t('scientific.growthConditions')} icon={Thermometer}>
            {fungus.optimalTemperature && (
              <DetailRow
                label={t('scientific.optimalTemperature')}
                value={`${fungus.optimalTemperature}°C`}
              />
            )}
            {fungus.maximalTemperature && (
              <DetailRow
                label={t('scientific.maximalTemperature')}
                value={`${fungus.maximalTemperature}°C`}
              />
            )}
            <DetailRow label={t('scientific.cultureMedium')} value={fungus.cultureMedium} />
          </DetailSection>
        )}

        {/* Identification */}
        <DetailSection title={t('scientific.identification')} icon={Fingerprint}>
          <DetailCodeList label={t('scientific.apiCode')} codes={fungus.apiCodes} />
        </DetailSection>

        {/* Biochemical Profile */}
        {[
          fungus.metabolism,
          fungus.secondaryMetabolites?.length,
          fungus.enzymes?.length,
          fungus.degradableSubstrates?.length,
        ].some(Boolean) && (
          <DetailSection title={t('scientific.biochemicalProfile')} icon={Dna}>
            <DetailRow label={t('scientific.metabolism')} value={fungus.metabolism} />
            <DetailTags
              label={t('scientific.secondaryMetabolites')}
              tags={fungus.secondaryMetabolites ?? []}
              variant="molecule"
            />
            <DetailTags
              label={t('scientific.enzymes')}
              tags={fungus.enzymes ?? []}
              variant="success"
            />
            <DetailTags
              label={t('scientific.degradableSubstrates')}
              tags={fungus.degradableSubstrates ?? []}
              variant="default"
            />
          </DetailSection>
        )}

        {/* Clinical & Applications */}
        <DetailSection title={t('scientific.clinicalInfo')} icon={AlertTriangle}>
          <DetailRow label={t('scientific.pathogenicity')} value={fungus.pathogenicity} />
          <DetailRow label={t('scientific.habitat')} value={fungus.habitat} />
          <DetailRow label={t('scientific.applications')} value={fungus.applications} />
          <DetailTags label={t('scientific.hosts')} tags={fungus.hosts ?? []} variant="warning" />
          <DetailRow label={t('scientific.toxins')} value={fungus.toxins} />
          <DetailRow label={t('scientific.allergens')} value={fungus.allergens} />
        </DetailSection>
      </div>
    </DetailPanelContent>
  );
}
