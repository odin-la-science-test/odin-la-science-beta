import { type KeyboardEvent, useRef, useState } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { Controller } from 'react-hook-form';

import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn } from '@/lib/utils';

import { Badge } from '../badge';
import { SaveIndicator } from './save-indicator';

interface InlineTagInputProps<TFieldValues extends FieldValues> {
  name: Path<TFieldValues>;
  control: Control<TFieldValues>;
  readOnly?: boolean;
  onFieldBlur?: () => void;
  className?: string;
  label?: string;
  saveStatus?: SaveStatus;
  placeholder?: string;
}

export function InlineTagInput<TFieldValues extends FieldValues>({
  name,
  control,
  readOnly = false,
  onFieldBlur,
  className,
  label,
  saveStatus,
  placeholder,
}: Readonly<InlineTagInputProps<TFieldValues>>) {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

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
          const tags: string[] = field.value ?? [];

          const addTag = (tag: string) => {
            const trimmed = tag.trim();
            if (trimmed && !tags.includes(trimmed)) {
              field.onChange([...tags, trimmed]);
              onFieldBlur?.();
            }
            setInputValue('');
          };

          const removeTag = (tag: string) => {
            field.onChange(tags.filter((t: string) => t !== tag));
            onFieldBlur?.();
          };

          const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag(inputValue);
            }
            if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
              removeTag(tags[tags.length - 1]!);
            }
          };

          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((tag: string) => (
                <Badge
                  key={tag}
                  variant="default"
                  className={cn(!readOnly && 'cursor-pointer')}
                  onClick={readOnly ? undefined : () => removeTag(tag)}
                >
                  {tag}
                  {!readOnly && <span className="ml-1 text-muted-foreground">{'×'}</span>}
                </Badge>
              ))}
              {!readOnly && (
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onBlur={() => {
                    if (inputValue.trim()) addTag(inputValue);
                  }}
                  placeholder={tags.length === 0 ? placeholder : '+'}
                  className={cn(
                    'min-w-[60px] flex-1 bg-transparent py-0.5 text-sm outline-none',
                    'placeholder:text-muted-foreground/50',
                  )}
                />
              )}
            </div>
          );
        }}
      />
    </div>
  );
}
