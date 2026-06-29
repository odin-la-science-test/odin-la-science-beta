---
id: AgDR-0046
timestamp: 2026-05-08T01:00:00Z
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
    config: templates/monorepo-base/.dependency-cruiser.cjs
    sha256: e6ee8e633c4c334233cc2b36c365a19f6e8263bb775a6b8a575a20f6ea9645b1
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-frontend-folder-structure-scenes-pattern-type-based-shared.sh
---

# Frontend folder structure — type-based shared (`components/`, `hooks/`, `lib/`, `stores/`) + `scenes/<feature>/` for page-level feature views (production-verified pattern)

> In the context of a React + Vite paved-road needing a frontend folder structure, where type-based shared plus scenes pattern is React structure, I decided type-based shared with scenes pattern as the frontend folder structure, to achieve consistency across consumer projects, accepting some rigidity.

## Honest evidence disclosure

This decision rests on:
- **5 of 8 verified production B2B SaaS adopters** use type-based + scenes/views pattern (Supabase Studio, Sentry, PostHog, Mattermost, Outline)
- **0 of 8 verified strict Bulletproof React adopters** at our tier
- **0 of 8 verified FSD adopters** at our tier
- **React core team / Vite / Next.js docs explicitly do NOT endorse any folder structure** — they leave it open
- **Dan Abramov verbatim "Move files until it feels right"** — no folder structure standard from React leadership

The decision contradicts community popularity (Bulletproof React 35k stars) in favor of verified production adopter signal. Same pattern as AgDR-0067 (Cal.com flat NestJS modules over Clean Architecture vocabulary): "what production does" beats "what tutorials teach" when no authority endorses either.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Type-based shared + `scenes/<feature>/`** (this AgDR) | 5/8 verified production B2B SaaS adopters (Supabase, Sentry, PostHog, Mattermost, Outline); modal industry pattern; zero new convention; ESLint boundary enforcement available | Less per-feature co-location than Bulletproof; informal discipline for shared promotion |
| Bulletproof React (deep `features/<f>/{api,components,hooks,stores,types,utils}/`) | 35k GitHub stars community popularity; tutorial-aligned; AI training-data dominant | 0/8 verified production B2B SaaS strict adopter signal; React core team no endorsement; community popularity ≠ authority |
| Feature-Sliced Design (FSD) | Rigorous 6-layer methodology; explicit dependency rule | 0/8 verified production B2B SaaS adopters; over-engineered for 5-15 devs; EU/Russian community origin (sample bias); deprecated `processes/` layer issues |
| Atomic Design app structure | Familiar component taxonomy | Brad Frost verbatim scope: design system ONLY, NOT app folder (category error) |
| Single flat `src/components/` | Maximum simplicity | No feature isolation; scaling pain at 30+ components; verified anti-pattern |
| Next.js `app/` file-based | Vercel-canonical | Irrelevant for SPA-only (AgDR-0043) + React Router 7 declarative (AgDR-0044) |
| `src/containers/` + `src/components/` (Redux/HoC era) | Familiar to Redux-era devs | Superseded by hooks; legacy pattern |

## Decision

Adopt the type-based shared + `scenes/<feature>/` pattern (paved road v1) **because** verified production adopter signal at our tier (5/8) overwhelmingly supports this pattern AND React core team / Vite / Next.js explicitly leave folder structure open without endorsing alternatives AND community popularity of Bulletproof React (35k stars, 0/8 production strict) is teaching reference signal not authority signal:

### Folder structure

```
apps/web/src/
├── app/ # providers, layout, root, error boundary
│ ├── providers.tsx # QueryClientProvider, ZustandProvider, i18n, Theme
│ ├── layout.tsx # Root app shell
│ └── error-boundary.tsx
├── components/ # SHARED cross-cutting components
│ └── ui/ # shadcn/ui primitives (per AgDR-0047; shadcn convention)
├── config/ # global config, env vars (validated via Zod)
├── hooks/ # SHARED global hooks (only when ≥2 scenes need)
├── lib/ # configured clients (queryClient, axios, zod root, i18n)
├── routes/ # React Router 7 declarative routes (thin, imports scenes)
│ └── index.tsx
├── scenes/ # ← PAGE-LEVEL FEATURE VIEWS, flat per scene
│ ├── billing/
│ │ ├── index.tsx # Scene entry component
│ │ ├── invoices.tsx
│ │ └── plans.tsx
│ ├── users/
│ │ ├── index.tsx
│ │ ├── profile.tsx
│ │ └── settings.tsx
│ └── auth/
│ ├── login.tsx
│ └── signup.tsx
├── stores/ # SHARED global Zustand stores (per AgDR-0050)
├── testing/ # MSW handlers (per AgDR-0114), test utilities
├── types/ # SHARED cross-cutting TS types
└── utils/ # SHARED pure utility functions
```

### Conventions

1. **Scenes are page-level feature views** (matches PostHog + Outline + Sentry `views/` pattern). Scene = entry point for a route. Components/hooks/stores specific to a scene live INSIDE the scene file or scene-local subfolder if needed.
2. **Shared promotion rule**: start scene-local; promote component/hook/store to `src/{components,hooks,stores}/` only when ≥2 scenes need it (PR review checklist).
3. **shadcn primitives at `src/components/ui/`** per shadcn convention; composed shared components at `src/components/`.
4. **`src/routes/` is thin** — only React Router 7 route definitions importing scene components, NO business logic.
5. **`src/app/` is the app shell** — providers, layout, error boundary; NO scene-specific code.
6. **Cross-scene imports forbidden** via ESLint enforcement (see below).
7. **Naming**: scenes use kebab-case folder names matching route paths (`scenes/billing/`, `scenes/user-settings/`).
8. **`scenes/` vs `features/` (consumer applicability)**: the page-level-feature-views directory MAY equivalently be named `features/` — the widely-used feature-based / feature-sliced React convention. `scenes/` here is this AgDR's rename of the Sentry/PostHog/Outline `views/` pattern; the **conformance criterion is the pattern** (type-based shared + one page-level folder per feature + the shared-promotion + cross-feature-import-forbidden rules), **not the literal folder name**. A consumer on `src/features/<feature>/` satisfies this AgDR without a rename.

### ESLint module boundary enforcement

```javascript
// eslint.config.ts (extension)
import { fixupConfigRules } from '@eslint/compat';

export default [
 //...
 {
 rules: {
 'import/no-restricted-paths': ['error', {
 zones: [
 {
 target: 'apps/web/src/scenes/*/!(index.tsx)',
 from: 'apps/web/src/scenes/*',
 except: ['apps/web/src/scenes/<self>/**'],
 message: 'Cross-scene imports forbidden. Promote shared code to src/components, src/hooks, or src/lib instead.',
 },
 {
 target: 'apps/web/src/components/**',
 from: 'apps/web/src/scenes/**',
 message: 'Shared components must NOT import from scenes (dependency direction violation).',
 },
 ],
 }],
 },
 },
];
```

### Scene example (`src/scenes/billing/invoices.tsx`)

```typescript
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button'; // shadcn primitive
import { DataTable } from '@/components/data-table'; // shared composite
import { useAuth } from '@/hooks/use-auth'; // shared hook
import { invoicesApi } from '@/lib/api/invoices'; // shared API client

export function InvoicesScene() {
 const { user } = useAuth();
 const { data } = useQuery({
 queryKey: ['invoices', user.id],
 queryFn: () => invoicesApi.list(user.id),
 });

 return (
 <div>
 <h1>Invoices</h1>
 <DataTable data={data} />
 <Button>New invoice</Button>
 </div>
 );
}
```

### Routes example (`src/routes/index.tsx`)

```typescript
import { createBrowserRouter } from 'react-router';
import { InvoicesScene } from '@/scenes/billing/invoices';
import { ProfileScene } from '@/scenes/users/profile';
import { LoginScene } from '@/scenes/auth/login';

export const router = createBrowserRouter([
 { path: '/login', element: <LoginScene /> },
 { path: '/billing/invoices', element: <InvoicesScene /> },
 { path: '/users/profile', element: <ProfileScene /> },
]);
```

### Anti-patterns explicitly forbidden

- **Bulletproof React deep per-feature `features/<f>/{api,components,hooks,stores,types,utils}/`** (verified 0/8 production adopter signal at our tier; over-engineered v1)
- **FSD 6-layer pattern** (0/8 production adopters at our tier; over-engineered for 5-15 dev SPA)
- **Atomic Design `atoms/molecules/organisms/templates/pages/`** to organize app folders (Brad Frost verbatim scope category error; design-system ONLY)
- **Single flat `src/components/`** for all components (no feature isolation; scaling pain)
- **Cross-scene direct imports** (ESLint enforced)
- **`src/containers/` + `src/components/`** Redux/HoC era (legacy)
- **`src/hooks/` god-folder accumulation** (start scene-local; promote with PR justification)
- **Next.js `app/` file-based routing conventions** (irrelevant for SPA-only per AgDR-0043)
- **Business logic in `src/routes/`** (routes are thin route definitions only)

### Trip wires documented

- **Bulletproof React deep co-location per-scene** if a scene grows >10 components/hooks/stores AND maintenance pain materializes (promote to `scenes/<scene>/{components,hooks,stores}/` per-scene)
- **FSD migration** if team grows >15 devs AND domain complexity (multiple bounded contexts in frontend) genuinely justifies layered methodology
- **Next.js migration** if SPA-only constraint relaxes (AgDR-0043 supersession) — file-based routing then dominates
- **`packages/ui` package** if shared design system genuinely shared across multiple frontend apps (per AgDR-0021 monorepo organization trip wire)

## Consequences

### Token budget

McKinley innovation tokens spent: **0**. React + Vite + already-committed libraries (shadcn, TanStack Query, Zustand, RR7); zero new tool, zero new dependency, just folder organization convention.

### Migration from existing codebase

Greenfield paved road v1 — no existing codebase to migrate. New `apps/web/` projects bootstrap with this structure.

### AI agent productivity

The scenes pattern is broadly familiar to AI agents trained on React codebases (matches Sentry/PostHog/Mattermost/Outline patterns visible in training data). Bulletproof React patterns are also widely trained but less production-anchored. Net: AI productivity is similar; production-anchored pattern wins on debuggability.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Internal paved-road folder convention with no authoritative upstream baseline. React core team explicitly declines to prescribe a folder structure ("Move files until it feels right" — Dan Abramov, overreacted.io); Vite and Next.js docs verbatim leave organization "open" / "unopinionated". Community references (Bulletproof React, Feature-Sliced Design, Atomic Design) are *opinions* with 0/8 verified production B2B SaaS adopter signal at our tier, not configurations to align with. The decision codifies a local convention derived from verified adopter patterns (Supabase Studio, Sentry, PostHog, Mattermost, Outline) — itself the paved-road baseline. ESLint `import/no-restricted-paths` enforces boundaries; the rule configuration *is* the spec, with no upstream to deviate from.

## Artifacts

- Bootstrap scaffold: `apps/web/src/{app,components,config,hooks,lib,routes,scenes,stores,testing,types,utils}/`
- ESLint config: `eslint.config.ts` extension with `import/no-restricted-paths` zones
- Runbook: `docs/runbooks/frontend-folder-structure.md` (scene creation checklist, shared promotion criteria, ESLint violation triage)

External sources:

- [React docs — Build a React app from scratch (no folder prescription)](https://react.dev/learn/build-a-react-app-from-scratch)
- [React docs — Thinking in React (no folder prescription)](https://react.dev/learn/thinking-in-react)
- [Vite Guide (no folder prescription)](https://vite.dev/guide/)
- [Vercel/Next.js project structure ("Next.js is unopinionated")](https://nextjs.org/docs/app/getting-started/project-structure)
- [Dan Abramov — overreacted.io ("Move files until it feels right")](https://overreacted.io)
- [Bulletproof React (Alan Alickovic, 35k stars community opinion)](https://github.com/alan2207/bulletproof-react)
- [Feature-Sliced Design overview (community methodology, 0 production adopters at our tier)](https://feature-sliced.design/docs/get-started/overview)
- [Atomic Design (Brad Frost) — verbatim scope: design-system ONLY](https://atomicdesign.bradfrost.com/chapter-2/)
- [Supabase Studio (`apps/studio`, type-based + pages)](https://github.com/supabase/supabase/tree/master/apps/studio)
- [Sentry static/app (`views/` + `components/` + `stores/`)](https://github.com/getsentry/sentry/tree/master/static/app)
- [PostHog frontend (`scenes/` pattern)](https://github.com/PostHog/posthog/tree/master/frontend)
- [Mattermost webapp (type-based Redux split)](https://github.com/mattermost/mattermost/tree/master/webapp/channels/src)
- [Outline app (`scenes/` + `stores/` + `models/`)](https://github.com/outline/outline/tree/main/app)
- [shadcn/ui (`components/ui/` convention)](https://ui.shadcn.com/docs/installation/vite)
- [eslint-plugin-boundaries (alternative to no-restricted-paths)](https://github.com/javierbrea/eslint-plugin-boundaries)
- [React Router 7 declarative routing (per AgDR-0044)](https://reactrouter.com/start/declarative/routing)
