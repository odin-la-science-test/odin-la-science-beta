import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';
import { Input, Label } from '@/components/ui';
import { cn } from '@/lib/utils';

import { ATOMIC_WEIGHTS, parseMolecularWeight } from '../types';

export function MolecularWeightCalculator() {
  const { t } = useTranslation();
  const [formula, setFormula] = useState('');

  const result = useMemo(() => parseMolecularWeight(formula), [formula]);

  const commonFormulas = ['H2O', 'NaCl', 'C6H12O6', 'H2SO4', 'Ca(OH)2', 'NaOH', 'HCl', 'NH3'];

  return (
    <FormSection
      id="molecular-weight"
      dataTour="molecular-weight"
      title={t('biotools.molecularWeight.title')}
      delay={2}
    >
      <p className="mb-4 text-xs text-muted-foreground">
        {t('biotools.molecularWeight.description')}
      </p>

      <div className="space-y-3">
        <div>
          <Label className="mb-1 block text-xs">{t('biotools.molecularWeight.formula')}</Label>
          <Input
            type="text"
            value={formula}
            onChange={(e) => setFormula(e.target.value)}
            placeholder="Ex: C6H12O6"
            className="font-mono text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {commonFormulas.map((f) => (
            <button
              key={f}
              onClick={() => setFormula(f)}
              className={cn(
                'chip-base px-2.5 py-1 font-mono text-xs',
                formula === f ? 'chip-active' : 'chip-inactive',
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {formula && result !== null && (
          <div className="rounded-lg border border-primary/15 bg-primary/5 p-3">
            <p className="text-xs text-muted-foreground">{t('biotools.common.result')}</p>
            <p className="text-lg font-semibold">{result.toFixed(3)} g/mol</p>
          </div>
        )}

        {formula && result === null && (
          <p className="text-xs text-destructive">{t('biotools.molecularWeight.invalid')}</p>
        )}

        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer transition-colors hover:text-foreground">
            {t('biotools.molecularWeight.elementsAvailable')}
          </summary>
          <div className="mt-2 flex flex-wrap gap-1">
            {Object.entries(ATOMIC_WEIGHTS).map(([sym, w]) => (
              <span key={sym} className="rounded bg-muted/50 px-1.5 py-0.5 font-mono">
                {sym} ({w})
              </span>
            ))}
          </div>
        </details>
      </div>
    </FormSection>
  );
}
