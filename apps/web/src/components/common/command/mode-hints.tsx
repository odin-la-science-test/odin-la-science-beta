import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// ModeHints — prefix chips (> @ # ?) shown when the command palette is empty.
// The chips are clickable: picking one pre-fills its prefix (via onPick) so the
// modes are discoverable by mouse, not only by typing them.
// ═══════════════════════════════════════════════════════════════════════════

export interface ModeHintsProps {
  t: (key: string) => string;
  /** Pre-fill the input with the given prefix (e.g. `> `) and refocus it. */
  onPick: (prefix: string) => void;
}

/** label = i18n key for the chip text; prefix = what gets typed when clicked. */
const MODE_CHIPS = [
  { labelKey: 'commandPalette.hints.commands', prefix: '> ' },
  { labelKey: 'commandPalette.hints.entities', prefix: '@ ' },
  { labelKey: 'commandPalette.hints.tags', prefix: '# ' },
  { labelKey: 'commandPalette.hints.ask', prefix: '? ' },
] as const;

export function ModeHints({ t, onPick }: Readonly<ModeHintsProps>) {
  return (
    <div className="flex items-center gap-2 border-b border-border/30 px-4 py-1.5">
      <span className="text-[10px] text-muted-foreground/60">
        {t('commandPalette.hints.label')}
      </span>
      {MODE_CHIPS.map((chip) => (
        <button
          key={chip.prefix}
          type="button"
          onClick={() => onPick(chip.prefix)}
          className={cn(
            'rounded bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground',
            'cursor-pointer transition-colors',
            'hover:bg-muted/70 hover:text-foreground',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          )}
        >
          {t(chip.labelKey)}
        </button>
      ))}
    </div>
  );
}
