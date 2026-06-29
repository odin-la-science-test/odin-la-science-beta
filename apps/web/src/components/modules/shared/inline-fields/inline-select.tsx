import type { Control, FieldValues, Path } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import { ChevronDown } from 'lucide-react';

import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn } from '@/lib/utils';

import { SaveIndicator } from './save-indicator';

interface InlineSelectOption {
  value: string;
  label: string;
}

interface InlineSelectProps<TFieldValues extends FieldValues> {
  name: Path<TFieldValues>;
  control: Control<TFieldValues>;
  options: InlineSelectOption[];
  readOnly?: boolean;
  onSave?: () => void;
  className?: string;
  label?: string;
  saveStatus?: SaveStatus;
  placeholder?: string;
}

export function InlineSelect<TFieldValues extends FieldValues>({
  name,
  control,
  options,
  readOnly = false,
  onSave,
  className,
  label,
  saveStatus,
  placeholder,
}: Readonly<InlineSelectProps<TFieldValues>>) {
  return (
    <div className={cn('py-1.5', className)}>
      {label && (
        <div className="mb-0.5 flex items-center gap-1.5">
          <span className="text-sm text-muted-foreground">{label}</span>
          {saveStatus && <SaveIndicator status={saveStatus} />}
        </div>
      )}
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          if (readOnly) {
            const selectedLabel = options.find((o) => o.value === field.value)?.label ?? '—';
            return <p className="text-sm font-medium">{selectedLabel}</p>;
          }

          return (
            <div className="relative">
              <select
                value={field.value ?? ''}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  onSave?.();
                }}
                className={cn(
                  '-mx-2 w-full appearance-none rounded-md bg-transparent px-2 py-1 pr-8 text-sm font-medium',
                  'cursor-pointer border border-transparent transition-all duration-150',
                  'hover:bg-muted/30',
                  'focus:border-border/50 focus:bg-muted/20 focus:ring-1 focus:ring-ring/20 focus:outline-none',
                )}
              >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-0 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>
          );
        }}
      />
    </div>
  );
}
