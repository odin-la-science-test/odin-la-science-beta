/**
 * Canonical lab tri-state boolean notation (SSOT) — the "+ / − / ?" glyph
 * convention for present / absent / unknown.
 *
 * Single source of truth for the GLYPHS only. This one piece of domain knowledge
 * (how OLS renders a biochemical-test plus/minus/unknown result) was hand-inlined
 * across BooleanToggle, BooleanBadge, BooleanValueRow and the comparison panel
 * (#828); centralising it here means a convention change (e.g. '?' → '±') happens
 * in one place instead of drifting across sites.
 *
 * NOTE — colours are deliberately NOT centralised here: the success/muted/dimmed
 * treatment is rendered differently per context (an interactive toggle uses
 * background colours, a detail row uses text colours, a badge uses a Badge
 * variant). Those are distinct visual treatments, not duplicated knowledge, so
 * each component keeps its own context-appropriate class mapping.
 */
export const BOOLEAN_TRISTATE_SYMBOL = {
  present: '+',
  absent: '−',
  unknown: '?',
} as const;

/** Map a tri-state boolean to its canonical glyph (true → +, false → −, null/undefined → ?). */
export function booleanTriStateSymbol(value: boolean | null | undefined): string {
  if (value === true) return BOOLEAN_TRISTATE_SYMBOL.present;
  if (value === false) return BOOLEAN_TRISTATE_SYMBOL.absent;
  return BOOLEAN_TRISTATE_SYMBOL.unknown;
}
