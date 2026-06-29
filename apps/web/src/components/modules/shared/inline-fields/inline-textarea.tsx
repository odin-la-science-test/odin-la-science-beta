import { useCallback } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import { Textarea } from '@/components/ui';
import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn, isRecord } from '@/lib/utils';

import { SaveIndicator } from './save-indicator';

interface InlineTextareaProps {
  registration: UseFormRegisterReturn;
  placeholder?: string;
  readOnly?: boolean;
  onFieldBlur?: () => void;
  className?: string;
  label?: string;
  saveStatus?: SaveStatus;
  rows?: number;
}

export function InlineTextarea({
  registration,
  placeholder,
  readOnly = false,
  onFieldBlur,
  className,
  label,
  saveStatus,
  rows = 4,
}: Readonly<InlineTextareaProps>) {
  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLTextAreaElement>) => {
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
        <p className="text-sm font-medium whitespace-pre-wrap">{displayValue || '—'}</p>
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
      <Textarea
        {...registration}
        placeholder={placeholder}
        rows={rows}
        onBlur={handleBlur}
        aiCorrection={false}
        className={cn(
          '-mx-2 w-full resize-none rounded-md bg-transparent px-2 py-1.5 text-sm font-medium',
          'border border-transparent transition-all duration-150',
          'hover:bg-muted/30',
          'focus:border-border/50 focus:bg-muted/20 focus:ring-1 focus:ring-ring/20 focus:outline-none',
          'placeholder:text-muted-foreground/50',
        )}
      />
    </div>
  );
}
