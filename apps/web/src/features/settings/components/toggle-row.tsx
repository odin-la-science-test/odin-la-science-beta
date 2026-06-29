import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// ─── Toggle Row ───

export interface ToggleRowProps {
  icon: ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}

export function ToggleRow({
  icon,
  label,
  description,
  checked,
  onChange,
}: Readonly<ToggleRowProps>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="flex w-full items-center gap-4 rounded-lg p-3 text-left transition-all duration-150 hover:bg-muted/30"
    >
      <div className={cn('shrink-0', checked ? 'text-foreground' : 'text-muted-foreground')}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {/* Toggle */}
      <div
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <div
          className={cn(
            'absolute top-0.5 h-4 w-4 rounded-full shadow-sm transition-transform duration-200',
            checked
              ? 'translate-x-4 bg-background'
              : 'translate-x-0.5 border border-border bg-background',
          )}
        />
      </div>
    </button>
  );
}
