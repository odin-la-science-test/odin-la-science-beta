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

import {
  AMOUNT_UNITS,
  CONC_UNITS,
  convertAmount,
  convertConcentration,
  convertMass,
  convertVolume,
  MASS_UNITS,
  VOLUME_UNITS,
} from '../calc';

type Kind = 'volume' | 'mass' | 'amount' | 'concentration';

const KINDS: Record<Kind, { units: string[]; fn: (v: number, f: string, t: string) => number }> = {
  volume: { units: VOLUME_UNITS, fn: convertVolume },
  mass: { units: MASS_UNITS, fn: convertMass },
  amount: { units: AMOUNT_UNITS, fn: convertAmount },
  concentration: { units: CONC_UNITS, fn: convertConcentration },
};

function UnitSelect({
  value,
  units,
  onChange,
}: Readonly<{ value: string; units: string[]; onChange: (v: string) => void }>) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v ?? value)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {units.map((u) => (
          <SelectItem key={u} value={u}>
            {u}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function UnitConverter() {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Kind>('volume');
  const [value, setValue] = useState('1');
  const [from, setFrom] = useState('L');
  const [to, setTo] = useState('mL');

  const { units, fn } = KINDS[kind];
  const result = useMemo(() => {
    const n = Number.parseFloat(value);
    return Number.isNaN(n) ? null : fn(n, from, to);
  }, [value, from, to, fn]);

  const onKind = (k: Kind) => {
    setKind(k);
    setFrom(KINDS[k].units[0]!);
    setTo(KINDS[k].units[1] ?? KINDS[k].units[0]!);
  };

  return (
    <FormSection id="convert" title={t('bufferCalc.convert.title')} delay={4}>
      <div className="mb-3 max-w-[200px]">
        <Select
          value={kind}
          onValueChange={(v) => {
            if (v) onKind(v);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <SelectItem key={k} value={k}>
                {t(`bufferCalc.convert.kind.${k}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
        <Input type="number" value={value} onChange={(e) => setValue(e.target.value)} />
        <UnitSelect value={from} units={units} onChange={setFrom} />
        <UnitSelect value={to} units={units} onChange={setTo} />
      </div>
      {result !== null && (
        <p className="mt-3 font-mono text-sm">
          = <span className="font-semibold">{result.toPrecision(6)}</span> {to}
        </p>
      )}
    </FormSection>
  );
}
