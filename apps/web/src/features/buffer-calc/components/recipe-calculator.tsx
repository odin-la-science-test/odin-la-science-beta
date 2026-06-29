import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, X } from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { Input } from '@/components/ui/input';

import { massToWeigh, volumeToDraw } from '../calc';

// Multi-component preparation calculator: for each component, mass to weigh
// (solid) or volume to draw (from a stock), scaled to the final volume.

interface Comp {
  name: string;
  conc: string; // final concentration, mol/L
  molarMass: string; // g/mol
  purity: string; // %
  stock: string; // stock conc mol/L (optional → volume to draw)
}

const EMPTY: Comp = { name: '', conc: '', molarMass: '', purity: '100', stock: '' };
const VOLUME_PRESETS = [50, 100, 250, 500, 1000, 5000, 10_000];

function computeRow(c: Comp, volumeMl: number): { mass: number | null; volume: number | null } {
  const conc = Number.parseFloat(c.conc);
  if (Number.isNaN(conc) || Number.isNaN(volumeMl) || volumeMl <= 0) {
    return { mass: null, volume: null };
  }
  const stock = Number.parseFloat(c.stock);
  if (!Number.isNaN(stock) && stock > 0) {
    return { mass: null, volume: volumeToDraw(stock, conc, volumeMl) };
  }
  const mm = Number.parseFloat(c.molarMass);
  const purity = Number.parseFloat(c.purity) || 100;
  if (Number.isNaN(mm)) return { mass: null, volume: null };
  return { mass: massToWeigh(conc, volumeMl / 1000, mm, purity), volume: null };
}

function CompRow({
  comp,
  volumeMl,
  onChange,
  onRemove,
}: Readonly<{
  comp: Comp;
  volumeMl: number;
  onChange: (patch: Partial<Comp>) => void;
  onRemove: () => void;
}>) {
  const { t } = useTranslation();
  const { mass, volume } = computeRow(comp, volumeMl);
  return (
    <div className="grid grid-cols-[1.4fr_1fr_1fr_0.8fr_1fr_auto] items-center gap-1.5">
      <Input value={comp.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={t('bufferCalc.recipe.name')} className="h-8" />
      <Input type="number" value={comp.conc} onChange={(e) => onChange({ conc: e.target.value })} placeholder="mol/L" className="h-8" />
      <Input type="number" value={comp.molarMass} onChange={(e) => onChange({ molarMass: e.target.value })} placeholder="g/mol" className="h-8" />
      <Input type="number" value={comp.purity} onChange={(e) => onChange({ purity: e.target.value })} placeholder="%" className="h-8" />
      <span className="font-mono text-xs">
        {mass != null && `${mass.toPrecision(4)} g`}
        {volume != null && `${volume.toPrecision(4)} mL`}
      </span>
      <button type="button" aria-label={t('bufferCalc.recipe.remove')} onClick={onRemove} className="text-muted-foreground hover:text-destructive">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function RecipeCalculator() {
  const { t } = useTranslation();
  const [volume, setVolume] = useState('100');
  const [comps, setComps] = useState<Comp[]>([{ ...EMPTY }]);
  const volumeMl = Number.parseFloat(volume);

  const patch = (i: number, p: Partial<Comp>) =>
    setComps((cs) => cs.map((c, idx) => (idx === i ? { ...c, ...p } : c)));

  return (
    <FormSection id="recipe" title={t('bufferCalc.recipe.title')} delay={6}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="text-xs">
          <span className="mb-1 block text-muted-foreground">{t('bufferCalc.recipe.volume')}</span>
          <Input type="number" value={volume} onChange={(e) => setVolume(e.target.value)} className="h-8 w-28" />
        </label>
        <div className="flex flex-wrap gap-1 self-end">
          {VOLUME_PRESETS.map((v) => (
            <button key={v} type="button" onClick={() => setVolume(String(v))} className="rounded border border-border/40 px-1.5 py-0.5 text-xs hover:bg-muted/50">
              {v >= 1000 ? `${v / 1000} L` : `${v} mL`}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        {comps.map((c, i) => (
          <CompRow
            key={i}
            comp={c}
            volumeMl={volumeMl}
            onChange={(p) => patch(i, p)}
            onRemove={() => setComps((cs) => cs.filter((_, idx) => idx !== i))}
          />
        ))}
      </div>
      <Button variant="outline" size="sm" className="mt-2 h-7 gap-1.5 text-xs" onClick={() => setComps((cs) => [...cs, { ...EMPTY }])}>
        <Plus className="h-3.5 w-3.5" />
        {t('bufferCalc.recipe.add')}
      </Button>
    </FormSection>
  );
}
