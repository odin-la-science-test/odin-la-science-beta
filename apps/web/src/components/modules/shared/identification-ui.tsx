import { type ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { booleanTriStateSymbol } from './boolean-tristate';

// ═══════════════════════════════════════════════════════════════════════════
// SHARED IDENTIFICATION UI COMPONENTS
// Based on Bacteriology implementation (Source of Truth)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Segmented chip styles ───
// Defined as @utility in index.css: chip-base, chip-active, chip-inactive

export interface ToggleButtonProps {
  readonly children: ReactNode;
  readonly active: boolean;
  readonly onClick: () => void;
  readonly variant?: 'default' | 'positive' | 'negative';
  readonly size?: 'default' | 'sm';
}

function getToggleActiveClass(variant: 'default' | 'positive' | 'negative'): string {
  if (variant === 'positive') return 'bg-violet-500 text-white shadow-sm';
  if (variant === 'negative') return 'bg-pink-500 text-white shadow-sm';
  return 'chip-active';
}

export function ToggleButton({
  children,
  active,
  onClick,
  variant = 'default',
  size = 'default',
}: ToggleButtonProps) {
  const activeClass = getToggleActiveClass(variant);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'chip-base justify-center',
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        active ? activeClass : 'chip-inactive',
      )}
    >
      {children}
    </button>
  );
}

export interface BooleanToggleProps {
  readonly label: string;
  readonly value: boolean | undefined;
  readonly onChange: (value: boolean | undefined) => void;
}

function getBooleanToggleClass(value: boolean | undefined): string {
  if (value === true) return 'bg-success text-white shadow-sm';
  if (value === false) return 'bg-muted text-muted-foreground';
  return 'text-muted-foreground/70 hover:text-foreground';
}

export function BooleanToggle({ label, value, onChange }: BooleanToggleProps) {
  const cycle = () => {
    if (value === undefined) onChange(true);
    else if (value === true) onChange(false);
    else onChange(undefined);
  };

  return (
    <button
      type="button"
      onClick={cycle}
      className={cn(
        'flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition-all',
        getBooleanToggleClass(value),
      )}
    >
      <span>{label}</span>
      <span className="font-bold">{booleanTriStateSymbol(value)}</span>
    </button>
  );
}
