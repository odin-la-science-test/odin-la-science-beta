import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';
import { Input, Label } from '@/components/ui';
import { cn } from '@/lib/utils';

import { BUFFER_RECIPES, type BufferRecipe } from '../types';

interface BufferSelectorProps {
  selected: BufferRecipe | null;
  onSelect: (recipe: BufferRecipe) => void;
  desiredPh: string;
  onDesiredPhChange: (v: string) => void;
  desiredVolume: string;
  onDesiredVolumeChange: (v: string) => void;
  desiredConcentration: string;
  onDesiredConcentrationChange: (v: string) => void;
}

export function BufferSelector({
  selected,
  onSelect,
  desiredPh,
  onDesiredPhChange,
  desiredVolume,
  onDesiredVolumeChange,
  desiredConcentration,
  onDesiredConcentrationChange,
}: Readonly<BufferSelectorProps>) {
  const { t } = useTranslation();

  return (
    <FormSection id="buffer-choice" title={t('bufferCalc.sections.choice')} delay={0}>
      <p className="mb-4 text-xs text-muted-foreground">
        {t('bufferCalc.sections.choiceDescription')}
      </p>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {BUFFER_RECIPES.map((recipe) => (
          <button
            key={recipe.name}
            onClick={() => onSelect(recipe)}
            className={cn(
              'chip-base px-3 py-1.5 text-xs',
              selected?.name === recipe.name ? 'chip-active' : 'chip-inactive',
            )}
          >
            {t(recipe.translationKey)}
          </button>
        ))}
      </div>

      {selected && (
        <div className="mb-4 space-y-1 rounded-lg bg-muted/50 p-3 text-xs">
          <p>
            <span className="font-medium">pKa :</span>{' '}
            {selected.components.map((c) => c.pKa).join(', ')}
          </p>
          <p>
            <span className="font-medium">pH :</span> {selected.phRange[0]} — {selected.phRange[1]}
          </p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label className="mb-1 block text-xs">pH</Label>
          <Input
            type="number"
            step="any"
            min={0}
            max={14}
            value={desiredPh}
            onChange={(e) => onDesiredPhChange(e.target.value)}
            placeholder="7.4"
            className="text-sm"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">{t('bufferCalc.inputs.volume')} (mL)</Label>
          <Input
            type="number"
            step="any"
            min={0}
            value={desiredVolume}
            onChange={(e) => onDesiredVolumeChange(e.target.value)}
            placeholder="100"
            className="text-sm"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">{t('bufferCalc.inputs.concentration')} (M)</Label>
          <Input
            type="number"
            step="any"
            min={0}
            value={desiredConcentration}
            onChange={(e) => onDesiredConcentrationChange(e.target.value)}
            placeholder="0.1"
            className="text-sm"
          />
        </div>
      </div>
    </FormSection>
  );
}
