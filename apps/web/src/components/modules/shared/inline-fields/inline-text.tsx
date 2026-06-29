import { useCallback } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn, isRecord } from '@/lib/utils';

import { SaveIndicator } from './save-indicator';

interface InlineTextProps {
  registration: UseFormRegisterReturn;
  placeholder?: string;
  readOnly?: boolean;
  onFieldBlur?: () => void;
  type?: 'text' | 'email' | 'tel' | 'number';
  className?: string;
  label?: string;
  saveStatus?: SaveStatus;
}

export function InlineText({
  registration,
  placeholder,
  readOnly = false,
  onFieldBlur,
  type = 'text',
  className,
  label,
  saveStatus,
}: Readonly<InlineTextProps>) {
  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      void registration.onBlur(e);
      onFieldBlur?.();
    },
    [registration, onFieldBlur],
  );

  if (readOnly) {
    const reg: unknown = registration;
    const displayValue = isRecord(reg) && typeof reg.value === 'string' ? reg.value : '';
    return (
      <div className={cn('py-2', className)}>
        {label && <span className="text-sm text-muted-foreground">{label}</span>}
        <p className="text-sm font-medium">{displayValue || '—'}</p>
      </div>
    );
  }

  return (
    <div className={cn('py-1.5', className)}>
      {label && (
        <div className="mb-0.5 flex items-center gap-1.5">
          <span className="text-sm text-muted-foreground">{label}</span>
          {saveStatus && <SaveIndicator status={saveStatus} />}
        </div>
      )}
      <input
        {...registration}
        type={type}
        placeholder={placeholder}
        onBlur={handleBlur}
        className={cn(
          '-mx-2 w-full rounded-md bg-transparent px-2 py-1 text-sm font-medium',
          'border border-transparent transition-all duration-150',
          'hover:bg-muted/30',
          'focus:border-border/50 focus:bg-muted/20 focus:ring-1 focus:ring-ring/20 focus:outline-none',
          'placeholder:text-muted-foreground/50',
        )}
      />
    </div>
  );
}
