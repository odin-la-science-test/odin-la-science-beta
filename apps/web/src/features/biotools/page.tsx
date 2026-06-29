import { useTranslation } from 'react-i18next';
import { Activity, Atom, Droplets, FlaskConical, ImageIcon, Table, TestTube } from 'lucide-react';

import { type SectionItem, SectionsLayout } from '@/components/modules/layout';

import {
  ConcentrationCalculator,
  DilutionCalculator,
  ImageAnalysisSection,
  MolecularWeightCalculator,
  OpticalDensityCalculator,
  PhBufferCalculator,
  SerialDilutionCalculator,
} from './components';

export function BiotoolsPage() {
  const { t } = useTranslation();

  const sections: SectionItem[] = [
    {
      id: 'dilution',
      icon: Droplets,
      labelKey: 'biotools.dilution.title',
      keywords: ['c1v1', 'dilution', 'volume'],
    },
    {
      id: 'concentration',
      icon: FlaskConical,
      labelKey: 'biotools.concentration.title',
      keywords: ['masse', 'concentration', 'molaire', 'g/l'],
    },
    {
      id: 'molecular-weight',
      icon: Atom,
      labelKey: 'biotools.molecularWeight.title',
      keywords: ['masse', 'molaire', 'formule', 'chimique'],
    },
    {
      id: 'serial-dilution',
      icon: Table,
      labelKey: 'biotools.serialDilution.title',
      keywords: ['serie', 'cascade', 'dilution'],
    },
    {
      id: 'ph-buffer',
      icon: TestTube,
      labelKey: 'biotools.phBuffer.title',
      keywords: ['ph', 'tampon', 'henderson', 'hasselbalch', 'pka'],
    },
    {
      id: 'optical-density',
      icon: Activity,
      labelKey: 'biotools.opticalDensity.title',
      keywords: ['beer', 'lambert', 'absorbance', 'do', 'od'],
    },
    {
      id: 'image-analysis',
      icon: ImageIcon,
      labelKey: 'biotools.imageAnalysis.title',
      keywords: ['image', 'analyse', 'contraste', 'histogramme', 'filtre', 'microscope'],
    },
  ];

  return (
    <SectionsLayout
      title={t('biotools.title')}
      iconName="calculator"
      backTo="/lab"
      sections={sections}
      maxWidth="max-w-3xl"
    >
      {(filteredSectionIds) => (
        <>
          {filteredSectionIds.includes('dilution') && <DilutionCalculator />}
          {filteredSectionIds.includes('concentration') && <ConcentrationCalculator />}
          {filteredSectionIds.includes('molecular-weight') && <MolecularWeightCalculator />}
          {filteredSectionIds.includes('serial-dilution') && <SerialDilutionCalculator />}
          {filteredSectionIds.includes('ph-buffer') && <PhBufferCalculator />}
          {filteredSectionIds.includes('optical-density') && <OpticalDensityCalculator />}
          {filteredSectionIds.includes('image-analysis') && <ImageAnalysisSection />}
        </>
      )}
    </SectionsLayout>
  );
}
