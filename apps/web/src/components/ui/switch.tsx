// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// SWITCH - Binary on/off toggle (role="switch")
//
// Compact pill toggle used for boolean settings. ON uses the theme primary
// (system pages); OFF uses bg-border. The unchecked thumb keeps a subtle border
// for definition against the track.
// ═══════════════════════════════════════════════════════════════════════════

interface SwitchProps {
  checked: boolean;
  onChange: () => void;
  /** Accessible label for the switch (required when no visible label is associated). */
  label?: string;
}

export function Switch({ checked, onChange, label }: Readonly<SwitchProps>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="shrink-0"
    >
      <div
        className={cn(
          'relative h-[18px] w-8 rounded-full transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <div
          className={cn(
            'absolute top-[1px] h-4 w-4 rounded-full shadow-sm transition-transform duration-200',
            checked
              ? 'translate-x-[14px] bg-background'
              : 'translate-x-[1px] border border-border bg-background',
          )}
        />
      </div>
    </button>
  );
}
