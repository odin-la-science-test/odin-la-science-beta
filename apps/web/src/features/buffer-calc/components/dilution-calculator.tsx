import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';
import { Input } from '@/components/ui/input';

import { type C1V1Inputs, solveC1V1C2V2 } from '../calc';

// C1·V1 = C2·V2 — leave exactly one field blank and it is computed.

const FIELDS: { key: keyof C1V1Inputs; labelKey: string }[] = [
  { key: 'c1', labelKey: 'bufferCalc.dilution.c1' },
  { key: 'v1', labelKey: 'bufferCalc.dilution.v1' },
  { key: 'c2', labelKey: 'bufferCalc.dilution.c2' },
  { key: 'v2', labelKey: 'bufferCalc.dilution.v2' },
];

export function DilutionCalculator() {
  const { t } = useTranslation();
  const [vals, setVals] = useState<Record<keyof C1V1Inputs, string>>({
    c1: '',
    v1: '',
    c2: '',
    v2: '',
  });

  const solved = useMemo(() => {
    const parsed: C1V1Inputs = {};
    for (const { key } of FIELDS) {
      const n = Number.parseFloat(vals[key]);
      if (!Number.isNaN(n)) parsed[key] = n;
    }
    return solveC1V1C2V2(parsed);
  }, [vals]);

  return (
    <FormSection id="dilution" title={t('bufferCalc.dilution.title')} delay={2}>
      <p className="mb-3 font-mono text-[11px] text-muted-foreground/70">C₁·V₁ = C₂·V₂</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {FIELDS.map(({ key, labelKey }) => {
          const computed = solved?.key === key;
          return (
            <label key={key} className="text-xs">
              <span className="mb-1 block text-muted-foreground">{t(labelKey)}</span>
              <Input
                type="number"
                value={computed ? solved.value.toPrecision(4) : vals[key]}
                readOnly={computed}
                onChange={(e) => setVals((s) => ({ ...s, [key]: e.target.value }))}
                className={computed ? 'bg-primary/5 font-mono font-semibold' : ''}
              />
            </label>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t('bufferCalc.dilution.hint')}</p>
    </FormSection>
  );
}
