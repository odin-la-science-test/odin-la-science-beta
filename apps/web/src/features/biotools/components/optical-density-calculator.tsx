import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';

import { CalculatorInput, CalculatorResult, SolveForPicker } from './calculator-primitives';

type SolveFor = 'concentration' | 'absorbance' | 'epsilon';

export function OpticalDensityCalculator() {
  const { t } = useTranslation();
  const [solveFor, setSolveFor] = useState<SolveFor>('concentration');
  const [absorbance, setAbsorbance] = useState('');
  const [epsilon, setEpsilon] = useState('');
  const [pathLength, setPathLength] = useState('1');
  const [concentration, setConcentration] = useState('');

  const result = useMemo(() => {
    const l = parseFloat(pathLength);
    if (isNaN(l) || l <= 0) return null;

    switch (solveFor) {
      case 'concentration': {
        const a = parseFloat(absorbance);
        const e = parseFloat(epsilon);
        if (isNaN(a) || isNaN(e) || e <= 0) return null;
        return {
          value: a / (e * l),
          label: t('biotools.opticalDensity.concentration'),
          unit: 'mol/L',
        };
      }
      case 'absorbance': {
        const c = parseFloat(concentration);
        const e = parseFloat(epsilon);
        if (isNaN(c) || isNaN(e) || c <= 0 || e <= 0) return null;
        return { value: e * l * c, label: t('biotools.opticalDensity.absorbance'), unit: '' };
      }
      case 'epsilon': {
        const a = parseFloat(absorbance);
        const c = parseFloat(concentration);
        if (isNaN(a) || isNaN(c) || c <= 0) return null;
        return { value: a / (l * c), label: 'ε', unit: 'L/(mol·cm)' };
      }
    }
  }, [solveFor, absorbance, epsilon, pathLength, concentration, t]);

  const options: { key: SolveFor; label: string }[] = [
    { key: 'concentration', label: t('biotools.opticalDensity.concentration') },
    { key: 'absorbance', label: t('biotools.opticalDensity.absorbance') },
    { key: 'epsilon', label: 'ε' },
  ];

  return (
    <FormSection id="optical-density" title={t('biotools.opticalDensity.title')} delay={5}>
      <p className="mb-2 text-xs text-muted-foreground">
        {t('biotools.opticalDensity.description')}
      </p>
      <p className="mb-4 font-mono text-[11px] text-muted-foreground/70">A = ε × l × c</p>

      <SolveForPicker options={options} value={solveFor} onChange={setSolveFor} />

      <div className="grid grid-cols-2 gap-3">
        <CalculatorInput
          label={`${t('biotools.opticalDensity.absorbance')} (A)`}
          value={solveFor === 'absorbance' ? '' : absorbance}
          onChange={setAbsorbance}
          isTarget={solveFor === 'absorbance'}
          min={0}
        />
        <CalculatorInput
          label="ε (L/(mol·cm))"
          value={solveFor === 'epsilon' ? '' : epsilon}
          onChange={setEpsilon}
          isTarget={solveFor === 'epsilon'}
          min={0}
        />
        <CalculatorInput
          label={`${t('biotools.opticalDensity.pathLength')} (cm)`}
          value={pathLength}
          onChange={setPathLength}
          min={0}
        />
        <CalculatorInput
          label={`${t('biotools.opticalDensity.concentration')} (mol/L)`}
          value={solveFor === 'concentration' ? '' : concentration}
          onChange={setConcentration}
          isTarget={solveFor === 'concentration'}
          min={0}
        />
      </div>

      {result && (
        <CalculatorResult>
          {result.label} = {result.value.toPrecision(6)} {result.unit}
        </CalculatorResult>
      )}
    </FormSection>
  );
}
