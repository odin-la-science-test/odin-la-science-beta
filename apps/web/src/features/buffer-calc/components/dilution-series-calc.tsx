import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormSection } from '@/components/modules/shared';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { dilutionSeries, type DilutionStep } from '../calc';

// Quick serial-dilution table (1:2, 1:5, 1:10, log = 1:10, or custom factor).

const PRESETS = [
  { value: '2', labelKey: 'bufferCalc.series.1to2' },
  { value: '5', labelKey: 'bufferCalc.series.1to5' },
  { value: '10', labelKey: 'bufferCalc.series.1to10' },
];

export function DilutionSeriesCalc() {
  const { t } = useTranslation();
  const [stock, setStock] = useState('');
  const [factor, setFactor] = useState('10');
  const [steps, setSteps] = useState('6');

  const rows = useMemo(() => {
    const s = Number.parseFloat(stock);
    const f = Number.parseFloat(factor);
    const n = Number.parseInt(steps, 10);
    if (Number.isNaN(s) || Number.isNaN(f) || Number.isNaN(n)) return [];
    return dilutionSeries(s, f, Math.min(Math.max(n, 1), 24));
  }, [stock, factor, steps]);

  return (
    <FormSection id="series" title={t('bufferCalc.series.title')} delay={3}>
      <div className="mb-3 grid grid-cols-3 gap-3">
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">{t('bufferCalc.series.stock')}</span>
          <Input type="number" value={stock} onChange={(e) => setStock(e.target.value)} />
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">{t('bufferCalc.series.factor')}</span>
          <Select value={factor} onValueChange={(v) => setFactor(v ?? '10')}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {t(p.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">{t('bufferCalc.series.steps')}</span>
          <Input type="number" value={steps} onChange={(e) => setSteps(e.target.value)} />
        </label>
      </div>
      {rows.length > 0 && <SeriesTable rows={rows} />}
    </FormSection>
  );
}

function SeriesTable({ rows }: Readonly<{ rows: DilutionStep[] }>) {
  const { t } = useTranslation();
  return (
    <div className="overflow-hidden rounded-lg border border-border/30">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-2 text-left font-medium">{t('bufferCalc.series.step')}</th>
            <th className="px-4 py-2 text-right font-medium">{t('bufferCalc.series.conc')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/20">
          {rows.map((r) => (
            <tr key={r.step}>
              <td className="px-4 py-2">{r.step}</td>
              <td className="px-4 py-2 text-right font-mono">{r.concentration.toPrecision(4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
