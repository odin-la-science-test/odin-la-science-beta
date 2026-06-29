import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * WCAG 2.2 AA tag set per AgDR-0141 (the accessibility target) — the exact tags
 * Deque documents for level-AA conformance across WCAG 2.0 / 2.1 / 2.2.
 * Adopted as-is per AgDR-0118 (@axe-core/playwright as the E2E a11y CI tool).
 */
export const WCAG_22_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] as const;

type AxeViolation = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'][number];

export interface ScanOptions {
  /** CSS selectors excluded from the scan (e.g. an embedded third-party widget). */
  exclude?: string[];
  /**
   * axe rule ids disabled for verified false positives only. Every disable MUST
   * carry an inline justification and pass code review (AgDR-0155 / AgDR-0118
   * exemption mechanism) — never a blanket silencer for a real violation.
   */
  disabledRules?: string[];
}

function formatViolations(violations: readonly AxeViolation[]): string {
  return violations
    .map((v) => {
      const nodes = v.nodes.map((n) => `      ${n.target.join(' ')}`).join('\n');
      return `  • [${v.impact ?? 'n/a'}] ${v.id} — ${v.help}\n    ${v.helpUrl}\n${nodes}`;
    })
    .join('\n');
}

/**
 * Run an axe-core WCAG 2.2 AA scan on the page's current rendered state and
 * assert zero violations. A violation fails the test, which blocks the PR —
 * this is the AgDR-0118 tier-2 fitness function (per AgDR-0156). Exemptions are
 * narrow rule disables via {@link ScanOptions.disabledRules}, not broad skips.
 */
export async function expectNoA11yViolations(page: Page, options: ScanOptions = {}): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags([...WCAG_22_AA_TAGS]);
  for (const selector of options.exclude ?? []) {
    builder = builder.exclude(selector);
  }
  if (options.disabledRules && options.disabledRules.length > 0) {
    builder = builder.disableRules(options.disabledRules);
  }
  const { violations } = await builder.analyze();
  expect(
    violations,
    `Found ${violations.length} WCAG 2.2 AA violation(s):\n${formatViolations(violations)}`,
  ).toEqual([]);
}
