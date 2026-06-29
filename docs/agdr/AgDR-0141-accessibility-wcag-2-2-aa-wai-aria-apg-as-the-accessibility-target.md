---
id: AgDR-0141
timestamp: 2026-05-08T10:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/.lighthouserc.json
    sha256: 7861260a85793546b79d01d4944d65d6f242f3f30b5fb05c98724c58cdd727f8
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-accessibility-wcag-2-2-aa-wai-aria-apg-as-the-accessibility-target.sh
---

# Accessibility — WCAG 2.2 AA + WAI-ARIA APG 1.2 as the canonical accessibility target (umbrella)

> In the context of a B2B SaaS paved-road with EAA 2025+ obligations, where WCAG 2.2 AA + WAI-ARIA APG 1.2 are accessibility targets, I decided WCAG 2.2 AA + WAI-ARIA APG 1.2 as the accessibility target, to achieve EAA-compliant accessibility posture, accepting WCAG 2.2 AA verification effort.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **WCAG 2.2 AA + WAI-ARIA APG 1.2** | Latest W3C; legally compliant EU/US/CA; 9 new 2.2 criteria; 0 tokens | Implementation tooling (axe-core CI, jest-axe, ESLint plugin) to wire |
| WCAG 2.1 AA | Slightly more tooling; same legal coverage today | Not future-proof when EAA references 2.2 |
| WCAG 2.2 AAA global | Excellence | W3C explicitly says not feasible global; some criteria infeasible |
| EN 301 549 (EU procurement) | EU-specific | Defers to WCAG; not the operational target |
| Informal accessibility | 0 effort | Phantom refs (audit found 10); drift; legal risk |

## Decision

Adopt **WCAG 2.2 AA + WAI-ARIA APG 1.2** as the canonical accessibility umbrella **because** it is the latest W3C-stable legal target across all major jurisdictions, fully backward-compatible with 2.1, and the practical tooling chain (axe-core, jest-axe, eslint-plugin-jsx-a11y, @axe-core/react, Lighthouse) supports it natively. 0 tokens.

### 1. Install accessibility tooling

```bash
pnpm add -D @axe-core/playwright jest-axe @testing-library/jest-dom eslint-plugin-jsx-a11y @axe-core/react
```

### 2. ESLint config — `jsx-a11y/strict`

```ts
// eslint.config.ts (extends AgDR-0025)
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default [
 //...
 jsxA11y.flatConfigs.strict, // NOT 'recommended' — 'strict' is the production target
];
```

### 3. Playwright e2e — axe-core injection

```ts
// apps/web/tests/e2e/_a11y-helpers.ts
// @axe-core/playwright exports the AxeBuilder API (NOT injectAxe/checkA11y —
// those belong to the separate `axe-playwright` package).
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function expectA11yPasses(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

// Use in every route test:
test('login page is a11y conformant', async ({ page }) => {
 await page.goto('/login');
 await expectA11yPasses(page);
});
```

### 4. Vitest component tests — jest-axe

```ts
// apps/web/src/test/setup.ts
import { expect } from 'vitest';
import * as axeMatchers from 'jest-axe/extend-expect';
expect.extend(axeMatchers);

// Component test example:
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { Button } from '@/components/ui/button';

test('Button has no a11y violations', async () => {
 const { container } = render(<Button>Click me</Button>);
 expect(await axe(container)).toHaveNoViolations();
});
```

### 5. Dev-mode runtime checks — @axe-core/react

```tsx
// apps/web/src/main.tsx (extends AgDR-0024 entry point)
if (import.meta.env.DEV) {
 Promise.all([import('@axe-core/react'), import('react'), import('react-dom')])
.then(([axe, React, ReactDOM]) => axe.default(React, ReactDOM, 1000));
}
```

### 6. `<html lang>` per active i18n language

```tsx
// apps/web/src/providers/i18n-provider.tsx (extends AgDR-0051)
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export function HtmlLangSync(): null {
 const { i18n } = useTranslation();
 useEffect(() => {
 document.documentElement.lang = i18n.language;
 }, [i18n.language]);
 return null;
}
```

### 7. Lighthouse a11y score ≥95 in CI

```js
//.lighthouserc.json (extends AgDR-0142)
{
 "ci": {
 "assert": {
 "assertions": {
 "categories:accessibility": ["error", { "minScore": 0.95 }]
 }
 }
 }
}
```

### 8. Manual screen reader checklist

```markdown
<!-- apps/web/tests/a11y/screen-reader-checklist.md -->
# Screen reader smoke test (run once per release)

## NVDA + Chrome (Windows)
- [ ] Login flow announces field labels + errors
- [ ] Primary CTA announces purpose + state
- [ ] Navigation landmarks announced (banner, navigation, main, complementary, contentinfo)
- [ ] Form validation errors associated with fields (aria-describedby)
- [ ] Modal dialogs announce role + label, focus trapped

## VoiceOver + Safari (macOS)
- [ ] Same flows as NVDA
- [ ] Rotor navigation by headings/landmarks/links works

Document run date + tester + findings in: `apps/web/tests/a11y/screen-reader-runs.md`
```

### 9. Accessibility Statement page (EAA requirement)

```tsx
// apps/web/src/scenes/accessibility/page.tsx
// Generated from this AgDR + CI a11y reports + manual test logs
// Required by EAA Article 4 + ADA best practice + AODA section 14
```

### 10. Trip wires documented

- **WCAG 2.2 AAA scoped to login / payment / regulated-data screens**: when user research or compliance audit demands; AgDR revision with the specific criteria (1.4.6, 2.4.9, 3.3.5 etc.) per surface
- **EN 301 549 explicit reference** when EU public-sector procurement matters: include in Accessibility Statement
- **Reopen if WCAG 2.3 ships** (in W3C draft May 2026): mechanical migration since 2.3 is backward-compatible with 2.2
- **Custom widget without APG pattern**: do NOT invent ARIA; either find an APG pattern that fits or scope a deliberate research spike (AgDR revision) before shipping
- **Color contrast threshold downgrade**: never; AA contrast is non-negotiable

## Consequences

### Cost

@axe-core/* MIT + jest-axe MIT + eslint-plugin-jsx-a11y MIT = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Phantom AgDR references to non-existent accessibility AgDR (this umbrella exists now; fix the 10 dangling refs)
- Skipping `@axe-core/playwright` in e2e tests (regressions slip in)
- Skipping `jest-axe` in component tests (component-level a11y not caught until e2e)
- ESLint `jsx-a11y/recommended` instead of `strict` (too permissive)
- Inventing custom ARIA semantics for widgets covered by APG patterns
- WCAG AAA as global default (infeasible per W3C own guidance)
- Skipping `<html lang>` sync (screen reader reading order broken)
- Skipping manual screen reader testing (axe-core only catches ~30% of issues)
- Lighthouse a11y score below 95 merged to main (CI must block)
- `:focus` styles instead of `:focus-visible` (mouse click triggers undesirably)

### Token budget

McKinley innovation tokens spent: **0**. W3C WCAG 2.2 AA is THE legal accessibility standard; WAI-ARIA APG 1.2 is THE ARIA pattern catalog; axe-core is the industry-standard testing engine.

## Baseline & Deviations

**Baseline:** [W3C — WCAG 2.2 (Recommendation Oct 2023)](https://www.w3.org/TR/WCAG22/) + [W3C — WAI-ARIA Authoring Practices Guide 1.2](https://www.w3.org/WAI/ARIA/apg/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260509110127/https://www.w3.org/TR/WCAG22/
**SourceTier:** standards-body
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Conformance level | W3C describes A / AA / AAA; AAA not recommended as global policy | Adopt AA as canonical target; AAA reserved as trip wire for login/payment/regulated-data | W3C explicitly states AAA infeasible globally; legal targets (EAA / EN 301 549 / ADA) require AA |
| Automated testing | W3C/WAI describes manual + tool combination without prescribing a stack | Mandatory axe-core stack: `@axe-core/playwright` e2e + `jest-axe` unit + `@axe-core/react` dev + `eslint-plugin-jsx-a11y` strict + Lighthouse ≥95 | Mechanical enforcement at every CI stage; axe-core is the industry-standard engine |
| ESLint preset | `eslint-plugin-jsx-a11y` ships `recommended` and `strict` presets | `jsx-a11y/strict` mandatory (not `recommended`) | `recommended` is too permissive for production B2B SaaS |
| Screen reader coverage | WAI recommends testing on AT widely used by audience | Documented smoke test: NVDA + Chrome (Windows) and VoiceOver + Safari (macOS) per release | Covers majority AT footprint without exploding test matrix |

## Artifacts

- ESLint config: `eslint.config.ts` (`jsx-a11y/strict`)
- Playwright a11y helper: `apps/web/tests/e2e/_a11y-helpers.ts`
- Vitest setup: `apps/web/src/test/setup.ts` (jest-axe extend)
- Dev-mode runtime check: `apps/web/src/main.tsx` (@axe-core/react)
- HTML lang sync: `apps/web/src/providers/i18n-provider.tsx`
- Lighthouse config: `.lighthouserc.json` (a11y score ≥95)
- Screen reader checklist: `apps/web/tests/a11y/screen-reader-checklist.md`
- Accessibility Statement page: `apps/web/src/scenes/accessibility/page.tsx`
- Related AgDRs (these reference this umbrella): AgDR-0047 (Base UI = APG conformance), AgDR-0054 (charts), AgDR-0055 (markdown), AgDR-0056 (icons), AgDR-0057 (animation), AgDR-0062 (marketing graphics), AgDR-0035 (M3 colors), AgDR-0036 (color usage), AgDR-0038 (theme modes), AgDR-0039 (density)

External sources:

- [W3C — WCAG 2.2 (Recommendation Oct 2023)](https://www.w3.org/TR/WCAG22/)
- [W3C — WAI-ARIA Authoring Practices Guide 1.2](https://www.w3.org/WAI/ARIA/apg/)
- [European Accessibility Act 2025 (Directive 2019/882)](https://eur-lex.europa.eu/eli/dir/2019/882/oj)
- [EN 301 549 v3.2.1 (EU harmonized standard)](https://www.etsi.org/deliver/etsi_en/301500_301599/301549/03.02.01_60/en_301549v030201p.pdf)
- [Deque axe-core (industry-standard testing engine)](https://github.com/dequelabs/axe-core)
- [@axe-core/playwright on npm](https://www.npmjs.com/package/@axe-core/playwright)
- [jest-axe on npm](https://www.npmjs.com/package/jest-axe)
- [eslint-plugin-jsx-a11y on npm](https://www.npmjs.com/package/eslint-plugin-jsx-a11y)
- [@axe-core/react on npm](https://www.npmjs.com/package/@axe-core/react)
- [MDN — `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible)
- [MDN — `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
