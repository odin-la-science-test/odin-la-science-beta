import type { Control, FieldValues, Path } from 'react-hook-form';
import { Controller } from 'react-hook-form';

import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn } from '@/lib/utils';

import { SaveIndicator } from './save-indicator';

interface InlineColorPickerProps<TFieldValues extends FieldValues> {
  name: Path<TFieldValues>;
  control: Control<TFieldValues>;
  colors: { value: string; label: string; className: string }[];
  readOnly?: boolean;
  onSave?: () => void;
  className?: string;
  label?: string;
  saveStatus?: SaveStatus;
}

export function InlineColorPicker<TFieldValues extends FieldValues>({
  name,
  control,
  colors,
  readOnly = false,
  onSave,
  className,
  label,
  saveStatus,
}: Readonly<InlineColorPickerProps<TFieldValues>>) {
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
          const selected = colors.find((c) => c.value === field.value);

          if (readOnly) {
            return (
              <div className="flex items-center gap-2">
                {selected && <div className={cn('h-3 w-3 rounded-full', selected.className)} />}
                <span className="text-sm font-medium">{selected?.label ?? '—'}</span>
              </div>
            );
          }

          return (
            <div className="flex flex-wrap gap-1.5">
              {colors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => {
                    field.onChange(color.value);
                    onSave?.();
                  }}
                  className={cn(
                    'h-6 w-6 rounded-full transition-all duration-150',
                    color.className,
                    field.value === color.value
                      ? 'ring-2 ring-ring ring-offset-2 ring-offset-background'
                      : 'hover:scale-110',
                  )}
                  title={color.label}
                />
              ))}
            </div>
          );
        }}
      />
    </div>
  );
}
