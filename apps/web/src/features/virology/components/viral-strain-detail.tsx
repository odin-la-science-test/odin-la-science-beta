import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Bug, Dna, Microscope, Network } from 'lucide-react';

import {
  Badge,
  DetailCodeList,
  DetailPanelContent,
  DetailRow,
  DetailSection,
  DetailTags,
} from '@/components/modules';

import { genomeCompositionLabel } from '../config';
import type { ViralStrain } from '../types';
import { GENOME_COMPOSITION_BADGE_VARIANT } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// VIRAL STRAIN DETAIL — Detailed view of a reference virus strain
// Renders content for CollectionLayout's detail portal (AgDR-LOCAL-0044)
// ═══════════════════════════════════════════════════════════════════════════

interface ViralStrainDetailProps {
  viralStrain: ViralStrain;
  onClose: () => void;
}

interface SectionProps {
  viralStrain: ViralStrain;
  t: TFunction;
}

function ClassificationSection({ viralStrain, t }: Readonly<SectionProps>) {
  return (
    <DetailSection title={t('scientific.classification')} icon={Microscope}>
      <DetailRow
        label={t('scientific.species')}
        value={<span className="italic">{viralStrain.scientificName}</span>}
      />
      <DetailRow label={t('virology.realm')} value={viralStrain.realm} />
      <DetailRow label={t('virology.family')} value={viralStrain.family} />
      <DetailRow label={t('virology.genus')} value={viralStrain.genus} />
      <DetailRow
        label={t('virology.genomeComposition')}
        value={
          viralStrain.genomeComposition
            ? genomeCompositionLabel(viralStrain.genomeComposition, t)
            : null
        }
      />
    </DetailSection>
  );
}

function GenomeEcologySection({ viralStrain, t }: Readonly<SectionProps>) {
  return (
    <DetailSection title={t('virology.genomeAndEcology')} icon={Network}>
      <DetailRow
        label={t('virology.segments')}
        value={viralStrain.segmentCount != null ? String(viralStrain.segmentCount) : null}
      />
      <DetailRow label={t('virology.vector')} value={viralStrain.vector} />
      <DetailTags label={t('virology.host')} tags={viralStrain.hostRange ?? []} variant="warning" />
    </DetailSection>
  );
}

function MolecularReferencesSection({ viralStrain, t }: Readonly<SectionProps>) {
  const hasRefs = [
    viralStrain.genbankAccessions?.length,
    viralStrain.pdbStructureIds?.length,
    viralStrain.uniprotAccessions?.length,
  ].some(Boolean);
  if (!hasRefs) return null;
  return (
    <DetailSection title={t('virology.molecularReferences')} icon={Dna}>
      <DetailCodeList
        label={t('virology.genbankAccessions')}
        codes={(viralStrain.genbankAccessions ?? []).map((code) => ({ gallery: '', code }))}
      />
      <DetailCodeList
        label={t('virology.pdbStructures')}
        codes={(viralStrain.pdbStructureIds ?? []).map((code) => ({ gallery: '', code }))}
      />
      <DetailCodeList
        label={t('virology.uniprotAccessions')}
        codes={(viralStrain.uniprotAccessions ?? []).map((code) => ({ gallery: '', code }))}
      />
    </DetailSection>
  );
}

export function ViralStrainDetail({ viralStrain }: Readonly<ViralStrainDetailProps>) {
  const { t } = useTranslation();

  const genomeBadge = viralStrain.genomeComposition ? (
    <Badge variant={GENOME_COMPOSITION_BADGE_VARIANT[viralStrain.genomeComposition] ?? 'outline'}>
      {genomeCompositionLabel(viralStrain.genomeComposition, t)}
    </Badge>
  ) : undefined;

  return (
    <DetailPanelContent
      title={viralStrain.scientificName}
      subtitle={viralStrain.strainName ?? undefined}
      icon={Bug}
      badge={genomeBadge}
    >
      <div className="space-y-6">
        <ClassificationSection viralStrain={viralStrain} t={t} />
        <GenomeEcologySection viralStrain={viralStrain} t={t} />
        <MolecularReferencesSection viralStrain={viralStrain} t={t} />
      </div>
    </DetailPanelContent>
  );
}
