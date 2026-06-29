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

import { pHStrongAcid, pHStrongBase, pHWeakAcid, pHWeakBase } from '../calc';

type Mode = 'strongAcid' | 'strongBase' | 'weakAcid' | 'weakBase';

const MODES: Mode[] = ['strongAcid', 'strongBase', 'weakAcid', 'weakBase'];
const NEEDS_PK: Record<Mode, boolean> = {
  strongAcid: false,
  strongBase: false,
  weakAcid: true,
  weakBase: true,
};

function compute(mode: Mode, conc: number, pk: number): number {
  switch (mode) {
    case 'strongAcid':
      return pHStrongAcid(conc);
    case 'strongBase':
      return pHStrongBase(conc);
    case 'weakAcid':
      return pHWeakAcid(pk, conc);
    case 'weakBase':
      return pHWeakBase(pk, conc);
  }
}

function ModeField({
  mode,
  onChange,
}: Readonly<{ mode: Mode; onChange: (m: Mode) => void }>) {
  const { t } = useTranslation();
  return (
    <label className="text-xs">
      <span className="mb-1 block text-muted-foreground">{t('bufferCalc.ph.mode')}</span>
      <Select
        value={mode}
        onValueChange={(v) => {
          if (v) onChange(v);
        }}
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MODES.map((m) => (
            <SelectItem key={m} value={m}>
              {t(`bufferCalc.ph.modes.${m}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function PhCalculator() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('strongAcid');
  const [conc, setConc] = useState('');
  const [pk, setPk] = useState('');

  const ph = useMemo(() => {
    const c = Number.parseFloat(conc);
    const k = Number.parseFloat(pk);
    if (Number.isNaN(c)) return null;
    if (NEEDS_PK[mode] && Number.isNaN(k)) return null;
    const v = compute(mode, c, k);
    return Number.isNaN(v) ? null : v;
  }, [mode, conc, pk]);

  return (
    <FormSection id="ph" title={t('bufferCalc.ph.title')} delay={5}>
      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <ModeField mode={mode} onChange={setMode} />
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">{t('bufferCalc.ph.conc')}</span>
          <Input type="number" value={conc} onChange={(e) => setConc(e.target.value)} />
        </label>
        {NEEDS_PK[mode] && (
          <label className="text-xs">
            <span className="mb-1 block text-muted-foreground">{t('bufferCalc.ph.pk')}</span>
            <Input type="number" value={pk} onChange={(e) => setPk(e.target.value)} />
          </label>
        )}
      </div>
      {ph !== null && <p className="font-mono text-lg font-semibold">pH = {ph.toFixed(2)}</p>}
    </FormSection>
  );
}
