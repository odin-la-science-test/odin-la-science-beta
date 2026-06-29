import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// COLOR PALETTE PICKER — Grid of predefined colors for group conversations
// ═══════════════════════════════════════════════════════════════════════════

const COLORS = [
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#84CC16',
  '#22C55E',
  '#14B8A6',
  '#06B6D4',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#F43F5E',
] as const;

interface ColorPalettePickerProps {
  value: string | null;
  onChange: (color: string | null) => void;
  className?: string;
}

export function ColorPalettePicker({
  value,
  onChange,
  className,
}: Readonly<ColorPalettePickerProps>) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {COLORS.map((color) => {
        const isSelected = value === color;
        return (
          <button
            key={color}
            type="button"
            onClick={() => onChange(isSelected ? null : color)}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full transition-all',
              'ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
              isSelected && 'ring-2 ring-foreground/50 ring-offset-2',
            )}
            style={{ backgroundColor: color }}
          >
            {isSelected && <Check className="h-3.5 w-3.5 text-white drop-shadow-sm" />}
          </button>
        );
      })}
    </div>
  );
}
