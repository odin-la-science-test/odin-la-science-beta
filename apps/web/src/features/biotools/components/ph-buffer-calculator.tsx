import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';

import { CalculatorInput, CalculatorResult, SolveForPicker } from './calculator-primitives';

type SolveFor = 'ph' | 'acid' | 'base';

export function PhBufferCalculator() {
  const { t } = useTranslation();
  const [solveFor, setSolveFor] = useState<SolveFor>('ph');
  const [pka, setPka] = useState('');
  const [acid, setAcid] = useState('');
  const [base, setBase] = useState('');
  const [ph, setPh] = useState('');

  const result = useMemo(() => {
    const pkaVal = parseFloat(pka);
    if (isNaN(pkaVal)) return null;

    switch (solveFor) {
      case 'ph': {
        const a = parseFloat(acid);
        const b = parseFloat(base);
        if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) return null;
        return { value: pkaVal + Math.log10(b / a), label: 'pH' };
      }
      case 'acid': {
        const b = parseFloat(base);
        const p = parseFloat(ph);
        if (isNaN(b) || isNaN(p) || b <= 0) return null;
        return { value: b / Math.pow(10, p - pkaVal), label: t('biotools.phBuffer.acid') };
      }
      case 'base': {
        const a = parseFloat(acid);
        const p = parseFloat(ph);
        if (isNaN(a) || isNaN(p) || a <= 0) return null;
        return { value: a * Math.pow(10, p - pkaVal), label: t('biotools.phBuffer.base') };
      }
    }
  }, [solveFor, pka, acid, base, ph, t]);

  const options: { key: SolveFor; label: string }[] = [
    { key: 'ph', label: 'pH' },
    { key: 'acid', label: t('biotools.phBuffer.acid') },
    { key: 'base', label: t('biotools.phBuffer.base') },
  ];

  return (
    <FormSection id="ph-buffer" title={t('biotools.phBuffer.title')} delay={4}>
      <p className="mb-2 text-xs text-muted-foreground">{t('biotools.phBuffer.description')}</p>
      <p className="mb-4 font-mono text-[11px] text-muted-foreground/70">
        pH = pKa + log₁₀([A⁻]/[HA])
      </p>

      <SolveForPicker options={options} value={solveFor} onChange={setSolveFor} />

      <div className="grid grid-cols-2 gap-3">
        <CalculatorInput label="pKa" value={pka} onChange={setPka} placeholder="4.76" />
        <CalculatorInput
          label="pH"
          value={solveFor === 'ph' ? '' : ph}
          onChange={setPh}
          isTarget={solveFor === 'ph'}
          placeholder="7.0"
        />
        <CalculatorInput
          label={`[HA] — ${t('biotools.phBuffer.acid')} (mol/L)`}
          value={solveFor === 'acid' ? '' : acid}
          onChange={setAcid}
          isTarget={solveFor === 'acid'}
          min={0}
        />
        <CalculatorInput
          label={`[A⁻] — ${t('biotools.phBuffer.base')} (mol/L)`}
          value={solveFor === 'base' ? '' : base}
          onChange={setBase}
          isTarget={solveFor === 'base'}
          min={0}
        />
      </div>

      {result && (
        <CalculatorResult>
          {result.label} = {result.value.toPrecision(4)}
        </CalculatorResult>
      )}
    </FormSection>
  );
}
