import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftRight,
  Beaker,
  Calculator,
  Droplets,
  FlaskRound,
  ListOrdered,
  Package,
  TestTube,
} from 'lucide-react';

import { type SectionItem, SectionsLayout } from '@/components/modules/layout';

import {
  BufferSelector,
  DilutionCalculator,
  DilutionSeriesCalc,
  PhCalculator,
  RecipeCalculator,
  StockSolutions,
  UnitConverter,
  VolumeCalculator,
} from './components';
import type { BufferRecipe } from './types';

const SECTIONS: SectionItem[] = [
  { id: 'buffer-choice', icon: FlaskRound, labelKey: 'bufferCalc.sections.choice', keywords: ['tampon', 'buffer', 'recette'] },
  { id: 'volume-calc', icon: Calculator, labelKey: 'bufferCalc.sections.volumes', keywords: ['volume', 'henderson', 'hasselbalch'] },
  { id: 'recipe', icon: Beaker, labelKey: 'bufferCalc.recipe.title', keywords: ['masse', 'peser', 'composant', 'mass'] },
  { id: 'dilution', icon: Droplets, labelKey: 'bufferCalc.dilution.title', keywords: ['dilution', 'c1v1', 'c2v2'] },
  { id: 'series', icon: ListOrdered, labelKey: 'bufferCalc.series.title', keywords: ['série', 'series', 'cascade'] },
  { id: 'ph', icon: TestTube, labelKey: 'bufferCalc.ph.title', keywords: ['ph', 'acide', 'base', 'pka'] },
  { id: 'convert', icon: ArrowLeftRight, labelKey: 'bufferCalc.convert.title', keywords: ['conversion', 'unité', 'unit'] },
  { id: 'stock-solutions', icon: Package, labelKey: 'bufferCalc.sections.stock', keywords: ['stock', 'inventaire'] },
];

export function BufferCalcPage() {
  const { t } = useTranslation();
  const [selectedRecipe, setSelectedRecipe] = useState<BufferRecipe | null>(null);
  const [desiredPh, setDesiredPh] = useState('');
  const [desiredVolume, setDesiredVolume] = useState('');
  const [desiredConcentration, setDesiredConcentration] = useState('');

  return (
    <SectionsLayout
      title={t('bufferCalc.title')}
      iconName="flask-round"
      backTo="/lab"
      sections={SECTIONS}
      maxWidth="max-w-3xl"
    >
      {(ids) => (
        <>
          {ids.includes('buffer-choice') && (
            <BufferSelector
              selected={selectedRecipe}
              onSelect={setSelectedRecipe}
              desiredPh={desiredPh}
              onDesiredPhChange={setDesiredPh}
              desiredVolume={desiredVolume}
              onDesiredVolumeChange={setDesiredVolume}
              desiredConcentration={desiredConcentration}
              onDesiredConcentrationChange={setDesiredConcentration}
            />
          )}
          {ids.includes('volume-calc') && (
            <VolumeCalculator
              recipe={selectedRecipe}
              desiredPh={desiredPh}
              desiredVolume={desiredVolume}
              desiredConcentration={desiredConcentration}
            />
          )}
          {ids.includes('recipe') && <RecipeCalculator />}
          {ids.includes('dilution') && <DilutionCalculator />}
          {ids.includes('series') && <DilutionSeriesCalc />}
          {ids.includes('ph') && <PhCalculator />}
          {ids.includes('convert') && <UnitConverter />}
          {ids.includes('stock-solutions') && <StockSolutions />}
        </>
      )}
    </SectionsLayout>
  );
}
