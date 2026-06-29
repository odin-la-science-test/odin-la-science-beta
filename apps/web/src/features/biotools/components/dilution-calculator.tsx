import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';

import { CalculatorInput, CalculatorResult, SolveForPicker } from './calculator-primitives';

type SolveFor = 'c1' | 'v1' | 'c2' | 'v2';

export function DilutionCalculator() {
  const { t } = useTranslation();
  const [solveFor, setSolveFor] = useState<SolveFor>('v2');
  const [c1, setC1] = useState('');
  const [v1, setV1] = useState('');
  const [c2, setC2] = useState('');
  const [v2, setV2] = useState('');

  const result = useMemo(() => {
    const values = {
      c1: Number.parseFloat(c1),
      v1: Number.parseFloat(v1),
      c2: Number.parseFloat(c2),
      v2: Number.parseFloat(v2),
    };
    const needed: Record<SolveFor, (keyof typeof values)[]> = {
      c1: ['v1', 'c2', 'v2'],
      v1: ['c1', 'c2', 'v2'],
      c2: ['c1', 'v1', 'v2'],
      v2: ['c1', 'v1', 'c2'],
    };
    const deps = needed[solveFor];
    if (deps.some((k) => isNaN(values[k]) || values[k] <= 0)) return null;

    switch (solveFor) {
      case 'c1':
        return (values.c2 * values.v2) / values.v1;
      case 'v1':
        return (values.c2 * values.v2) / values.c1;
      case 'c2':
        return (values.c1 * values.v1) / values.v2;
      case 'v2':
        return (values.c1 * values.v1) / values.c2;
    }
  }, [solveFor, c1, v1, c2, v2]);

  const fields: { key: SolveFor; label: string; value: string; set: (v: string) => void }[] = [
    { key: 'c1', label: t('biotools.dilution.c1'), value: c1, set: setC1 },
    { key: 'v1', label: t('biotools.dilution.v1'), value: v1, set: setV1 },
    { key: 'c2', label: t('biotools.dilution.c2'), value: c2, set: setC2 },
    { key: 'v2', label: t('biotools.dilution.v2'), value: v2, set: setV2 },
  ];

  return (
    <FormSection id="dilution" dataTour="dilution" title={t('biotools.dilution.title')} delay={0}>
      <p className="mb-4 text-xs text-muted-foreground">{t('biotools.dilution.description')}</p>

      <SolveForPicker options={fields} value={solveFor} onChange={setSolveFor} wrap />

      <div className="grid grid-cols-2 gap-3">
        {fields.map((f) => {
          // The solve-for field is disabled and shows the computed 4th value (the card
          // promises the 4th is calculated automatically) — so it reflects `result`,
          // not user input.
          const isTarget = solveFor === f.key;
          const targetValue = result != null ? result.toPrecision(6) : '';
          return (
            <CalculatorInput
              key={f.key}
              label={f.label}
              value={isTarget ? targetValue : f.value}
              onChange={f.set}
              isTarget={isTarget}
              type={isTarget ? 'text' : 'number'}
              min={0}
            />
          );
        })}
      </div>

      {result != null && (
        <CalculatorResult>
          {fields.find((f) => f.key === solveFor)?.label} = {result.toPrecision(6)}
        </CalculatorResult>
      )}
    </FormSection>
  );
}
