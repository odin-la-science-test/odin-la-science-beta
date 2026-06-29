---
id: AgDR-0146
timestamp: 2026-05-07T06:30:00Z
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
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# In-app help component patterns + driver.js as the in-app tour library

> In the context of a B2B SaaS paved-road needing in-app help, where driver.js is OSS in-app tour library plus per-component help patterns, I decided driver.js + in-app help component patterns, to achieve self-hosted in-app guidance, accepting driver.js's older SVG-overlay approach vs CSS-only alternatives.

## Options Considered

### Tour library

| Option | Pros | Cons |
|--------|------|------|
| **driver.js (^1.4, MIT, ~14k stars, ~10 KB headless)** | Pure CSS+JS framework-agnostic = perfect Tailwind v4 compat; lightweight bundle; OLS continuity; AI-agent-friendly (plain JS objects); industry-standard for headless React tours 2026 | Linear simple flows by default (mitigated: trip wire to Shepherd.js for complex branching) |
| Shepherd.js (~12k stars, MIT) | A11y solid; conditional branching friendlier | Heavier (~25-30 KB with Tippy.js dep); trip-wire alternative when complex branching genuinely needed |
| Intro.js | ~22k stars (most popular by raw downloads) | **AGPL-3.0 free tier viral on private SaaS app code** — commercial license needed; fails AgDR-0003 free-self-host; **EXPLICITLY BANNED** |
| tourguide.js | Intro.js fork | Same AGPL-3.0 viral effect; **BANNED** |
| React Joyride | React-specific established | Maintenance tepid 2025-2026; larger bundle; React-specific lock-in vs driver.js framework-agnostic; **REJECTED** |
| Reactour | Modern React-specific | Declining momentum 2026; **REJECTED** |
| Onborda | Newer 2024 | Next.js-focused, incompatible with Vite SPA (AgDR-0043); **REJECTED** |
| Pendo/Userpilot/Appcues/Userflow/Userflow | Polished SaaS no-code | **Paid SaaS clash AgDR-0003**; GDPR vendor review burden; **REJECTED** |

### Hover tooltips

| Option | Pros | Cons |
|--------|------|------|
| **shadcn/ui Tooltip via Base UI primitives** (already in stack) | Already adopted via AgDR-0047; Tailwind native; a11y from primitives; i18n via t | None |
| react-tooltip / Tippy.js | Established libs | Duplicate primitives we already have via shadcn/ui |
| Custom Tooltip component | Full control | Reinvents shadcn/ui Tooltip |

### Empty states + first-run UX

| Option | Pros | Cons |
|--------|------|------|
| **Custom React components + shadcn/ui empty-state pattern + Tailwind** | Zero new deps; matches Linear/Vercel/PostHog pattern; full UX control | Each project implements its own (paved-road template scaffolds) |
| Empty-state library | DRY across projects | None at production-grade quality 2026 |

### In-app changelog

| Option | Pros | Cons |
|--------|------|------|
| **Bell-icon dropdown reading CHANGELOG.md** (custom ~50 LoC) | Linear/Vercel/GitHub pattern; non-interruptive; reads existing CHANGELOG (per AgDR-0108 Release Please); ~50 LoC custom; zero new dep | Initial implementation per project (paved-road template scaffolds) |
| Modal-on-load reading CHANGELOG.md | Visible to all users | Anti-pattern: interrupts workflow, dismissed without reading; rejected |
| Headway / Beamer SaaS | Polished UX | Paid SaaS clash AgDR-0003; third-party script SOC 2 vendor review |
| FeatureDrop (newer 2024 OSS) | MIT, no SaaS fees | Lower adoption 2026 (re-evaluate in 12 months) |

### In-app knowledge base

| Option | Pros | Cons |
|--------|------|------|
| **Deep-link to external docs (AgDR-0145)** + custom search modal | Single source of truth (external Astro Starlight per AgDR-0145); zero in-app code; users find via Google anyway | None for B2B SaaS |
| Embed iframe of external docs | Inline UX | Iframe complexity; SEO loss; mobile issues |
| Crisp / Intercom / Helpscout | Polished chat + KB | Paid SaaS clash AgDR-0003 + GDPR vendor review |
| Chatwoot self-hosted | OSS, free | Additional service complexity (Postgres + Redis + Rails + Sidekiq); overkill v1 |
| Papercups self-hosted | OSS | Project declining 2024-2026; rejected |

## Decision

Chosen: **Mandate driver.js as in-app tour library + shadcn Tooltip + custom empty states + bell-icon changelog dropdown + deep-link to AgDR-0145 external docs + ban Intro.js (AGPL viral) + reject React Joyride/Reactour/Onborda + reject paid SaaS + defer in-app KB widget + trip wire to Shepherd.js for complex branching**, because:

1. **Choose Boring Technology framework rigorously applied** — driver.js is the boring incumbent for headless React tour library 2026 (~14k stars MIT, ~10 KB headless, framework-agnostic, OLS continuity); shadcn Tooltip + empty states + bell-icon changelog are within-ecosystem boring patterns already committed via AgDR-0047.
2. **Glyph 2024 within-ecosystem boring** — driver.js wraps with `t` from react-i18next per AgDR-0051 trivially; mandated component patterns within shadcn/ui + Tailwind + Markdown ecosystems already committed.
3. **Right tool for right problem**:
 - Hover help → shadcn Tooltip (already in stack)
 - Empty states → custom React + Tailwind
 - Changelog → bell-icon dropdown (non-interruptive)
 - KB → deep-link to external docs (AgDR-0145)
 - Tours → **driver.js mandated** (lightweight, framework-agnostic, OLS continuity)
4. **Strategic tour deployment, NOT modal-on-load** — Pendo 2024 benchmark documents median tour completion 12% / skip 70% means tours should be deployed for high-impact onboarding moments only (first-tenant setup, payment flow first use, complex feature discovery), NOT modal-on-load every session.
5. **Modal-on-load changelog explicitly rejected** as anti-pattern (interrupts UX, dismissed without reading); bell-icon dropdown is Linear/Vercel/GitHub boring pattern.
6. **Intro.js EXPLICITLY BANNED** due to AGPL-3.0 viral effect on private SaaS app code (commercial license required, fails AgDR-0003 free-self-host); tourguide.js fork same ban.
7. **React Joyride / Reactour / Onborda REJECTED** — Joyride tepid maintenance + larger bundle + React-specific lock-in vs driver.js framework-agnostic; Reactour declining momentum; Onborda Next.js-focused incompatible with Vite SPA (AgDR-0043).
8. **Paid SaaS in-app help platforms REJECTED** (Pendo/Userpilot/Appcues/Userflow/Headway/Beamer + Crisp/Intercom/Helpscout = paid SaaS clash AgDR-0003 + GDPR vendor review burden).
9. **In-app KB widget DEFERRED** — users find help via Google + external docs site (AgDR-0145) is sufficient.
10. **Trip wire to Shepherd.js** — if a paved-road project requires complex conditional branching (tour changing steps based on user role or tenant config) that driver.js doesn't support natively.
11. **Re-evaluation triggers** — when product analytics + feature flags AgDRs adopted, tour effectiveness becomes measurable (A/B testing completion rates) for evidence-based optimization.
12. **Eliminations**: Permit-not-mandate (replaced with mandate driver.js for paved-road consistency); Intro.js (AGPL ban); React Joyride/Reactour/Onborda (tepid/declining/incompatible); Pendo/Userpilot etc (paid SaaS); In-app KB widgets (paid + service complexity); Modal-on-load changelog (anti-pattern).
13. **Zero McKinley innovation token spent**.

## Consequences

### Mandated patterns (every paved-road project)

#### 1. Hover tooltips — shadcn Tooltip wrapper

```tsx
// src/components/ui/help-tooltip.tsx
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface HelpTooltipProps {
 i18nKey: string;
 ariaLabel?: string;
}

export function HelpTooltip({ i18nKey, ariaLabel }: HelpTooltipProps) {
 const { t } = useTranslation();
 return (
 <Tooltip>
 <TooltipTrigger aria-label={ariaLabel ?? t('help.openTooltip')}>
 <HelpCircle className="h-4 w-4 text-muted-foreground" />
 </TooltipTrigger>
 <TooltipContent>{t(i18nKey)}</TooltipContent>
 </Tooltip>
 );
}
```

Usage : `<HelpTooltip i18nKey="settings.tenant.help" />`

#### 2. Empty states — custom React + shadcn pattern

Paved-road template scaffolds `<EmptyState>` component with shadcn/ui empty-state classes + Tailwind + i18n. Used per feature for first-run UX (no items in list, no projects yet, etc.).

#### 3. Bell-icon changelog dropdown

```tsx
// Build-time: generate CHANGELOG.json manifest from CHANGELOG.md (Keep-a-Changelog format)
// Per AgDR-0108 Release Please CHANGELOG.md exists at repo root

// src/components/changelog-bell.tsx
import { Bell } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useChangelogStore } from '@/stores/changelog'; // Zustand AgDR-0050
import changelog from '@/data/changelog.json';

export function ChangelogBell() {
 const { lastSeenVersion, markAsSeen } = useChangelogStore();
 const unread = changelog.entries.filter(e => e.version > lastSeenVersion).length;
 return (
 <Popover onOpenChange={open => open && markAsSeen()}>
 <PopoverTrigger className="relative">
 <Bell className="h-5 w-5" />
 {unread > 0 && <span className="absolute -top-1 -right-1...">{unread}</span>}
 </PopoverTrigger>
 <PopoverContent>
 <ul>
 {changelog.entries.slice(0, 10).map(e => (
 <li key={e.version}>
 <strong>v{e.version}</strong> — {e.summary}
 </li>
 ))}
 </ul>
 </PopoverContent>
 </Popover>
 );
}
```

#### 4. Help / KB deep-link to external docs

```tsx
// src/components/ui/help-link.tsx
interface HelpLinkProps {
 articleSlug: string; // matches AgDR-0145 docs URL slug
 children: React.ReactNode;
}

export function HelpLink({ articleSlug, children }: HelpLinkProps) {
 const docsUrl = `${import.meta.env.VITE_DOCS_URL}/${articleSlug}`;
 return (
 <a href={docsUrl} target="_blank" rel="noopener noreferrer">
 {children} ↗
 </a>
 );
}
```

Usage : `<HelpLink articleSlug="guides/tenants/create">Learn more about tenants</HelpLink>`

### Mandated tour library — driver.js

Every paved-road project uses `driver.js ^1.4` for in-app guided tours :

```ts
// src/components/tours/new-tenant-tour.ts
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useTranslation } from 'react-i18next';

export function useNewTenantTour() {
 const { t } = useTranslation();

 return driver({
 showProgress: true,
 steps: [
 {
 element: '#new-tenant-button',
 popover: {
 title: t('tour.newTenant.title'),
 description: t('tour.newTenant.description'),
 },
 },
 //... more steps
 ],
 });
}

// In component:
const tour = useNewTenantTour();
useEffect(() => {
 if (isFirstVisit) tour.drive();
}, []);
```

Tour styling overrides via Tailwind v4 in `src/styles/driver-overrides.css` (driver.js exposes CSS variables for theming).

### Strategic tour deployment guidance

Per Pendo 2024 benchmark (median tour completion 12% / skip 70%), tours should be deployed strategically for **high-impact onboarding moments**:

- ✅ First-tenant setup (one-time, high-value)
- ✅ Payment flow first use (revenue-critical)
- ✅ Complex feature discovery (when feature exists but discoverability is low per analytics)
- ❌ NOT modal-on-load every session (anti-pattern)
- ❌ NOT for every minor feature (skip-rate too high)

Trip wire to revisit tour deployment when product analytics + feature flags AgDRs land — tours become measurable A/B.

### Trip wire to Shepherd.js (complex branching)

If a paved-road project requires **complex conditional branching** that driver.js doesn't support natively (e.g., tour with different paths based on user role, tenant config, or feature flags), evaluate **Shepherd.js (~12k stars, MIT)** — friendlier conditional branching at cost of heavier bundle (~25-30 KB with Tippy.js dep).

### Banned / rejected

- **Intro.js** (AGPL-3.0 free tier viral effect on private SaaS app code; commercial license required = clash AgDR-0003) — **EXPLICITLY BANNED**
- **tourguide.js** (Intro.js fork, same AGPL viral) — **BANNED**
- **React Joyride** (maintenance tepid 2025-2026; larger bundle; React-specific lock-in vs driver.js framework-agnostic) — **REJECTED**
- **Reactour** (declining momentum 2026) — **REJECTED**
- **Onborda** (Next.js-focused, incompatible with Vite SPA per AgDR-0043) — **REJECTED**

### Rejected paid SaaS

- **Pendo / Userpilot / Appcues / Userflow** (in-app onboarding) → AgDR-0003 clash + GDPR vendor review
- **Headway / Beamer** (changelog) → AgDR-0003 clash + third-party script SOC 2 burden
- **Crisp / Intercom / Helpscout** (in-app KB) → AgDR-0003 clash + GDPR
- **Chatwoot self-hosted** (in-app KB) → service complexity (Postgres + Redis + Rails + Sidekiq); rejected v1

### Documentation surface architecture (3 surfaces clarified)

| Surface | AgDR | Tools |
|---------|------|-------|
| Internal developer/operator docs | [AgDR-0144](AgDR-0144-diataxis-as-documentation-structure-framework.md) | Markdown + Diataxis 4-quadrant + GitHub rendering |
| External customer-facing product docs | [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md) | Astro Starlight + Scalar + Pagefind + hybrid feature-grouped + native i18n |
| **In-app help / onboarding** | **This AgDR (0146)** | shadcn Tooltip + custom empty states + bell-icon changelog + deep-link to AgDR-0145 + mandated tour lib driver.js (Shepherd.js trip wire for complex branching) |

### i18n integration

All in-app help text strings (Tooltip content, empty state copy, changelog summaries, tour step text) use react-i18next `t` keys per AgDR-0051.

### Re-evaluation triggers

- **Product analytics adoption** (PostHog or similar) + **feature flags adoption** → tours become measurable (A/B test completion rates), evidence-based mandate becomes possible
- **AI agent tour generation** matures (2027+) → revisit driver.js automation pattern
- **FeatureDrop** or similar OSS in-app changelog tool reaches Stryker-class maturity → re-evaluate vs custom bell-icon
- **Customer success team** owns in-app KB content → re-evaluate Chatwoot self-hosted

### Migration path if superseded

- Mandated component patterns are project-scoped React components — replaceable per-project
- Tour library swap (driver.js → Shepherd.js) is mechanical (handler step format)

### OLS reference

OLS uses `driver.js ^1.4.0` for interactive guided tours. Paved road **mandates** driver.js as the in-app tour library for paved-road consistency (deployed strategically for high-impact onboarding moments per the Pendo benchmark guidance, not modal-on-load); Shepherd.js remains the trip wire for complex conditional branching.

## Baseline & Deviations

**Baseline:** [driver.js — Getting started + Configuration docs](https://driverjs.com/docs/installation) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260321014847/https://driverjs.com/docs/installation
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- Tour construction via the documented `driver({ steps: [...] })` API with `element` selectors and `popover: { title, description }` per step — matches the canonical driver.js v1.4 API surface.
- `showProgress: true` option used as documented for step counters in the popover.
- CSS import (`'driver.js/dist/driver.css'`) follows the vendor-prescribed setup; theming via documented CSS variables in a paved-road `driver-overrides.css`.
- Programmatic invocation pattern (`tour.drive`) aligns with vendor examples; first-visit gating via React `useEffect` is a standard host-app integration, not a deviation from driver.js itself.
- i18n integration uses `t` from react-i18next around plain-string step text — driver.js step strings are framework-agnostic strings by design, supporting this wrapping without modification.
- Strategic deployment guidance (high-impact onboarding moments only; not modal-on-load) is consistent with driver.js's own documentation positioning the library as a tool for guided tours, not interrupt modals — vendor takes no position requiring otherwise.

## Artifacts

- This AgDR
- driver.js (mandated): <https://driverjs.com>
- driver.js GitHub (MIT): <https://github.com/kamranahmedse/driver.js>
- Shepherd.js (trip wire — complex branching): <https://shepherdjs.dev>
- Shepherd.js GitHub (MIT): <https://github.com/shepherd-pro/shepherd>
- Intro.js (BANNED — AGPL-3.0): <https://introjs.com/docs/getting-started/license>
- AGPL-3.0 viral effect explained: <https://vaultinum.com/blog/essential-guide-to-agpl-compliance-for-tech-companies>
- React Joyride (discouraged): <https://github.com/gilbarbara/react-joyride>
- Pendo — product analytics / onboarding benchmarks vendor: <https://www.pendo.io/resources/>
- shadcn/ui Tooltip (mandated): <https://ui.shadcn.com/docs/components/tooltip>
- Base UI Tooltip primitive: <https://base-ui.com/react/components/tooltip>
- Keep a Changelog format (CHANGELOG.md source): <https://keepachangelog.com>
- Linear changelog UX (bell-icon dropdown reference): <https://linear.app/changelog>
- FeatureDrop (newer 2024 OSS, re-evaluate trip wire): <https://featuredrop.dev>
- Pendo/Userpilot/Appcues (paid SaaS — REJECTED clash AgDR-0003): respective vendor sites
- Crisp/Intercom/Helpscout (paid SaaS in-app KB — REJECTED clash AgDR-0003): respective vendor sites
- Chatwoot self-hosted (rejected v1 — service complexity): <https://www.chatwoot.com>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19), [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) (Tailwind v4), [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/ui Tooltip + empty states), [AgDR-0050](AgDR-0050-zustand-as-client-state-library.md) (Zustand for `lastSeenChangelogVersion`), [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (i18n integration), [AgDR-0108](AgDR-0108-semantic-release-with-gitea-plugin-and-monorepo-wrapper.md) (CHANGELOG.md source for bell-icon dropdown), [AgDR-0144](AgDR-0144-diataxis-as-documentation-structure-framework.md) (internal dev docs surface), [AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md) (external product docs surface for KB deep-links)
- OLS reference: OLS line 42 — OLS uses driver.js. Paved road mandates driver.js as the in-app tour library (deployed strategically for high-impact onboarding moments, not modal-on-load; Shepherd.js trip wire for complex branching).
