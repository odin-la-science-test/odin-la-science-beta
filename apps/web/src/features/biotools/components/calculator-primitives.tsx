import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Input, Label } from '@/components/ui';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// BIOTOOLS CALCULATOR PRIMITIVES
//
// The biotools calculators (dilution, optical-density, ph-buffer, …) all share
// one piece of UI knowledge: the "solve-for" segmented picker, the numeric input
// that blanks-and-labels itself when it is the computed target, and the result
// card. That chrome MUST stay consistent across every calculator — it is the
// same knowledge, not a coincidence, and recurs in 3+ calculators (DRY at the
// 2nd occurrence / Rule of Three satisfied, AgDR-0154). The formulas and field
// sets stay in each calculator because they ARE the independent knowledge.
// ═══════════════════════════════════════════════════════════════════════════

interface SolveForOption<K extends string> {
  key: K;
  label: ReactNode;
}

/** Segmented chip picker selecting which variable a calculator solves for. */
export function SolveForPicker<K extends string>({
  options,
  value,
  onChange,
  wrap = false,
}: Readonly<{
  options: readonly SolveForOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Allow chips to wrap onto multiple rows (used when there are 4+ options). */
  wrap?: boolean;
}>) {
  const { t } = useTranslation();
  return (
    <div className="mb-4">
      <Label className="mb-1.5 block text-xs">{t('biotools.dilution.solveFor')}</Label>
      <div className={cn('flex gap-1.5', wrap && 'flex-wrap')}>
        {options.map((o) => (
          <button
            key={o.key}
            onClick={() => onChange(o.key)}
            className={cn(
              'chip-base px-3 py-1.5 text-xs',
              value === o.key ? 'chip-active' : 'chip-inactive',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Labelled numeric input for a calculator field. When `isTarget` is true the
 * field is the computed value: it is disabled and shows the "calculated"
 * placeholder, matching the card's promise that the solve-for value is derived.
 */
export function CalculatorInput({
  label,
  value,
  onChange,
  isTarget = false,
  type = 'number',
  min,
  placeholder,
}: Readonly<{
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  isTarget?: boolean;
  type?: 'number' | 'text';
  /** Lower bound for the number input. Omit for values that may be negative (pKa, pH). */
  min?: number;
  /** Placeholder for the non-target state (default '0'). Ignored while `isTarget`. */
  placeholder?: string;
}>) {
  const { t } = useTranslation();
  return (
    <div>
      <Label className="mb-1 block text-xs">{label}</Label>
      <Input
        type={type}
        min={min}
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={isTarget}
        placeholder={isTarget ? t('biotools.common.calculated') : (placeholder ?? '0')}
        className="text-sm"
      />
    </div>
  );
}

/** Result card shown once a calculator has enough input to produce a value. */
export function CalculatorResult({ children }: Readonly<{ children: ReactNode }>) {
  const { t } = useTranslation();
  return (
    <div className="mt-4 rounded-lg border border-primary/15 bg-primary/5 p-3">
      <p className="text-xs text-muted-foreground">{t('biotools.common.result')}</p>
      <p className="text-lg font-semibold">{children}</p>
    </div>
  );
}
