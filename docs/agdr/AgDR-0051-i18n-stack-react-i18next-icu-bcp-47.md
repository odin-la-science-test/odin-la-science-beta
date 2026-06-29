---
id: AgDR-0051
timestamp: 2026-05-06T17:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/src/i18n.ts
    sha256: fb7c81a020f22aa2e9fb8d099e69f7c87db6e8dcb45891ad7ec4734df76f80ae
---

# i18n stack — `react-i18next` v17 + ICU MessageFormat + BCP 47 language tags + Tailwind logical properties

> In the context of a React 19 paved-road needing i18n with plural/gender/date formatting, where react-i18next v17 + ICU MessageFormat + BCP 47 language tags is TS i18n stack, I decided that stack as i18n, to achieve ICU pluralization plus BCP 47 standards, accepting i18next's older API.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **react-i18next v17 + ICU + BCP 47 + Tailwind logical** | ~6M weekly dl; ICU plural rules; SPA-friendly; 0 tokens | Documentation discipline (no runtime key interpolation) |
| @formatjs/react-intl | Strong JSX extraction tooling | Smaller React-specific community |
| next-intl | Next.js native | Framework-specific; we use Vite SPA |
| Lingui | Macro-based | Babel/SWC transform complexity |
| Bespoke i18n | Custom | Re-invents i18next |
| English-only | Simple | Fails EU multilingual market |

## Decision

Adopt **`react-i18next` v17 + `i18next-icu` ICU MessageFormat + BCP 47 language tags + Tailwind v4 logical properties** as the canonical i18n stack, **because** react-i18next is the boring React i18n incumbent (~6M weekly dl, MIT, since 2017), ICU MessageFormat is Unicode CLDR-standard (handles all language plural complexities), BCP 47 is IETF-standard language tagging, and Tailwind v4 logical properties solve RTL natively without dual stylesheets — alternatives are framework-specific (next-intl), build-complex (Lingui macros), or smaller community. Error code → translation binding lives in the Error Taxonomy umbrella (AgDR-0079) because that decision is API-shape-driven, not i18n-driven. 0 tokens.

### 1. Install

```bash
pnpm add react-i18next i18next i18next-icu i18next-http-backend i18next-browser-languagedetector
pnpm add -D i18next-cli
```

Key extraction uses **`i18next-cli`** — the official SWC-based successor to `i18next-parser`, which the i18next team [deprecated in 2025](https://github.com/i18next/i18next-parser/issues/1148). `i18next-cli migrate-config` converts a legacy `i18next-parser.config.*`. Critically, `i18next-cli` declares `engines.node: ">=22"` (Node 24 / current Active-LTS compatible), whereas `i18next-parser@9` froze at `^18 || ^20 || ^22` — under `engine-strict`, the stale field of the deprecated tool blocks installs on the Active-LTS runtime ([AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md)), the documented reason to migrate.

### 2. Init

```ts
// apps/web/src/i18n/i18n.ts
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import HttpBackend from 'i18next-http-backend';
import LanguageDetector from 'i18next-browser-languagedetector';
import ICU from 'i18next-icu';

i18next
.use(HttpBackend)
.use(LanguageDetector)
.use(ICU)
.use(initReactI18next)
.init({
 fallbackLng: { 'fr-CA': ['fr', 'en'], default: ['en'] },
 supportedLngs: ['en', 'en-US', 'fr', 'fr-FR', 'fr-CA', 'de', 'de-DE'],
 ns: ['common', 'auth', 'validation', 'dashboard', 'errors'],
 defaultNS: 'common',
 backend: { loadPath: '/locales/{{lng}}/{{ns}}.json' },
 interpolation: { escapeValue: false },
 });

export default i18next;
```

### 3. ESLint rule (forbid runtime key interpolation)

```ts
// eslint.config.ts
{
 rules: {
 'no-restricted-syntax': [
 'error',
 {
 selector: "CallExpression[callee.name='t'] > TemplateLiteral",
 message: 'Use static keys: t(\"key.path\"), not t(`${prefix}.key`). Extraction breaks otherwise.',
 },
 ],
 },
}
```

### 4. `<html lang>` + RTL sync

```tsx
// apps/web/src/providers/i18n-provider.tsx
import { I18nextProvider, useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import i18n from '@/i18n/i18n';

const RTL = new Set(['ar', 'he', 'fa', 'ur']);

function HtmlLangSync(): null {
 const { i18n } = useTranslation();
 useEffect(() => {
 document.documentElement.lang = i18n.language;
 document.documentElement.dir = RTL.has(i18n.language.split('-')[0]) ? 'rtl' : 'ltr';
 }, [i18n.language]);
 return null;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
 return (
 <I18nextProvider i18n={i18n}>
 <HtmlLangSync />
 {children}
 </I18nextProvider>
 );
}
```

### 5. Tailwind logical properties (RTL-ready)

```tsx
// ✓ RTL-aware
<div className="ms-4 me-2 ps-3 pe-1 text-start">

// ❌ LTR-only
<div className="ml-4 mr-2 pl-3 pr-1 text-left">
```

### 6. ICU MessageFormat usage

```json
{
 "items.count": "{count, plural, =0 {No items} one {# item} other {# items}}",
 "user.greeting": "Hello {name}, you have {messages, plural, one {one message} other {# messages}}"
}
```

### 7. Trip wires

- **FormatJS for JSX extraction** if `<FormattedMessage>` JSX-tree pattern needed
- **Translator workflow** (Crowdin / Lokalise / Weblate) when translator volume justifies
- **Backend-rendered emails**: backend uses `i18next` directly with same JSON files
- **AI translation pipeline** (LLM-assisted) — separate ADR

## Consequences

### Cost

react-i18next + i18next-icu + i18next-http-backend = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- Runtime key interpolation `t(\`${prefix}.${suffix}\`)` (extraction breaks)
- Bare ISO 639 (`fr` without region) when region-specific
- `ml-` / `mr-` / `pl-` / `pr-` directional (use logical `ms-`/`me-`/`ps-`/`pe-`)
- Skipping `<html lang>` sync (a11y regression)
- English strings hardcoded (use `t`)
- Mixing libraries (no FormatJS + react-i18next together)

### Token budget

McKinley innovation tokens spent: **0**.

## Baseline & Deviations

**Baseline:** [react-i18next v17 documentation](https://react.i18next.com/) + [Unicode CLDR](https://cldr.unicode.org/) + [BCP 47 / RFC 5646](https://datatracker.ietf.org/doc/html/rfc5646) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260409224851/https://react.i18next.com/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Message format | react-i18next supports its own interpolation syntax by default; ICU plugin is opt-in | Mandatory `i18next-icu` plugin enabling ICU MessageFormat | ICU handles language-specific plural complexity (Arabic 6 forms, Russian 4) and gender/select correctly; vendor default interpolation lacks CLDR plural rules |
| Translation key form | react-i18next supports dynamic key construction `t(\`${prefix}.x\`)` at runtime | Forbidden via ESLint `no-restricted-syntax` rule | `i18next-cli`'s static (SWC-based) extraction cannot resolve dynamic keys; missing keys would ship to production silently |
| Language tag normalization | i18next normalizes case internally but accepts non-canonical forms | Enforced BCP 47 canonical form (`fr-FR`, never `fr_FR` or `fr-fr`) in localStorage + `<html lang>` + DB | Consistent storage required across browser DOM, persistence and backend; vendor lenience would create downstream drift |
| `<html lang>` + `dir` synchronization | react-i18next does not sync `<html lang>` automatically | Mandatory React effect synchronizing `document.documentElement.lang` + `dir="rtl"` on RTL languages | Screen-reader reading order depends on `<html lang>`; AgDR-0141 a11y umbrella requires sync |
| RTL layout | not in react-i18next scope; Tailwind v4 ships logical properties | Mandatory `start/end`/`ms-`/`me-`/`ps-`/`pe-` logical utilities; ban directional `left/right`/`ml-`/`mr-` | Single stylesheet supports LTR + RTL without per-direction overrides |

## Artifacts

- i18n init: `apps/web/src/i18n/i18n.ts`
- Provider: `apps/web/src/providers/i18n-provider.tsx`
- ESLint rules: `eslint.config.ts`
- Translation files: `apps/web/public/locales/<lng>/<ns>.json`
- Error code binding: see AgDR-0079 Error Taxonomy umbrella

External sources:

- [react-i18next v17](https://react.i18next.com/)
- [Unicode CLDR](https://cldr.unicode.org/)
- [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/)
- [BCP 47 / RFC 5646 (language tags)](https://datatracker.ietf.org/doc/html/rfc5646)
- [i18next-cli (official key-extraction CLI, successor to the deprecated i18next-parser)](https://github.com/i18next/i18next-cli)
- [i18next-parser deprecation notice → use i18next-cli](https://github.com/i18next/i18next-parser/issues/1148)
- [Tailwind v4 logical properties](https://tailwindcss.com/docs/styling-with-utility-classes)
