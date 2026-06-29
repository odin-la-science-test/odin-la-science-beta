import { type MouseEvent } from 'react';
import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SELECTION CHECKBOX - Reusable checkbox for multi-selection
// ═══════════════════════════════════════════════════════════════════════════

interface SelectionCheckboxProps {
  isSelected: boolean;
  isDisabled?: boolean;
  onClick: (e: MouseEvent) => void;
  size?: 'sm' | 'md';
  'aria-label'?: string;
  className?: string;
}

export function SelectionCheckbox({
  isSelected,
  isDisabled,
  onClick,
  size = 'md',
  'aria-label': ariaLabel,
  className,
}: Readonly<SelectionCheckboxProps>) {
  const sizeClasses = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={isDisabled && !isSelected}
      className={cn(
        sizeClasses,
        'rounded-md border-2 transition-all duration-200',
        'flex items-center justify-center',
        isSelected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-muted hover:border-primary/50',
        isDisabled && !isSelected && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      {isSelected && <Check className={iconSize} strokeWidth={3} />}
    </button>
  );
}
