---
id: AgDR-0145
timestamp: 2026-05-07T05:30:00Z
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
  - subject: code
    mechanism: hash-pin
    config: docs/
---

# Astro Starlight + Scalar + Pagefind as the external customer-facing product documentation stack

> In the context of external customer-facing product documentation, where Astro Starlight + Scalar (OpenAPI) + Pagefind (search) is OSS docs stack with islands architecture, I decided that as the external product docs stack, to achieve fast static docs with API reference, accepting Astro's smaller community vs Docusaurus.

## Options Considered

### Site generator

| Option | Pros | Cons |
|--------|------|------|
| **Astro Starlight** | Tailwind v4 native (`@astrojs/starlight-tailwind`); React 19 islands via `@astrojs/react`; native i18n 40+ locales with hreflang SEO; Markdown-first MDX support; MIT OSS; built-in Pagefind search; Vite-based (same as our app per AgDR-0024); momentum 2026 (Cloudflare Workers AI/Biome/Tauri/Bun/Deno/Distr) | Smaller community than Docusaurus (~200k vs 3M weekly dl) |
| Docusaurus 3 (Meta) | Largest plugin ecosystem; native versioning; used by Supabase, Prisma, Redux, Babel | React 18 peer dep (we use React 19, isolated build OK but friction); Tailwind v4 integration awkward (PostCSS conflicts); slower builds; React-heavy SPA |
| Nextra (Vercel) | Used by Turborepo, SWR, Reactflow, Vercel; Vercel-adjacent | Pulls in Next.js — runs Node server just to serve docs (contradicts AgDR-0043 SPA-only spirit + AgDR-0104 nginx static) |
| VitePress | Vue ecosystem origin but framework-agnostic; Vite-based | Smaller community than Starlight; weaker i18n |
| MkDocs Material | FastAPI, Pydantic adopters | Python toolchain breaks Node monoculture (clash AgDR-0009 Node-only) |
| Mintlify / GitBook / Document360 | Polished UX (Mintlify "winning early-stage" — Cal.com/Resend/Trigger.dev/Inngest) | **Paid SaaS clash AgDR-0003** + vendor lock-in (content lives on their platform) |

### Structure

| Option | Pros | Cons |
|--------|------|------|
| **Hybrid feature-grouped** (Getting Started + Guides + API Reference + Concepts) | Matches all production-grade B2B SaaS leaders (Stripe/Linear/PostHog/Supabase/Resend); intuitive customer navigation by feature | Doesn't enforce taxonomy (mitigated: Starlight sidebar config) |
| Diataxis (4-quadrant) for external | Same framework as internal AgDR-0144 (consistency) | Confirmed unsuitable for product docs (Stripe/Linear/PostHog/Supabase don't use; "is this how-to or tutorial?" UX confusion); AgDR-0144 explicitly scopes Diataxis to internal docs only |
| Pure ad-hoc | Maximum flexibility | Chaos at scale; no template guidance |

### API reference

| Option | Pros | Cons |
|--------|------|------|
| **Scalar** | MIT, ~30k stars; modern UI; built-in "Try it" request console; embeds as Web Component in Starlight; reads AgDR-0075 OpenAPI spec; used by Hono, ElysiaJS, NestJS-Scalar plugin | Smaller than Redoc historically (closing gap fast 2024-2026) |
| Redocly OSS (Redoc) | Mature, polished | No "Try it" request console without paid tier (Redocly Pro) |
| Stoplight Elements | Was popular | Stalled post-SmartBear acquisition 2024; project health uncertain |
| Swagger UI | Original, ubiquitous | 2014 aesthetic; less embeddable in modern docs sites |

### Search

| Option | Pros | Cons |
|--------|------|------|
| **Pagefind (built-in Starlight)** | Static WASM index built at build time; zero backend infrastructure; handles ~10k pages comfortably; ships with Starlight default | Client-side search bundle (~50 KB); limit at very large doc corpora (>10k pages) |
| Algolia DocSearch | Polished UX; battle-tested at scale | Free tier OSS-only; private B2B SaaS docs pay standard Algolia (~$0.50/1K records — paid SaaS clash AgDR-0003) |
| Meilisearch self-hosted | OSS, modern, fast | Additional service to run; overkill for <10k docs (defer trip wire) |
| Typesense self-hosted | OSS, similar to Meilisearch | Same as Meilisearch (additional service) |

### i18n

| Option | Pros | Cons |
|--------|------|------|
| **Starlight native i18n** + separate catalog from app + Tolgee self-hosted (later TMS) | Native locale routing + hreflang SEO; separate catalog respects long-form Markdown vs short UI strings difference; Tolgee complements AgDR-0051 frontend i18n self-hosted ecosystem | Initial bilingual translation manual (mitigated: AI translation drafts + human review) |
| Share react-i18next catalog with app | Single source | Pollutes both workflows (translators + review cycles different); long-form vs short strings mismatch |
| Crowdin / Lokalise SaaS | Polished UX | Paid SaaS clash AgDR-0003 |

## Decision

Chosen: **Astro Starlight + Scalar + Pagefind + native i18n + static files behind Caddy + hybrid feature-grouped structure**, because:

1. **Choose Boring Technology framework rigorously applied** — Astro Starlight is the boring incumbent with momentum (Cloudflare Workers AI, Biome, Tauri, Bun, Deno verified adopters; multiple migrations *to* Starlight from Docusaurus); Vite-based (same toolchain as our app per AgDR-0024); MIT OSS self-host.
2. **Glyph 2024 within-ecosystem boring** — Astro Starlight stays within Vite + React + Tailwind + Markdown + Caddy ecosystems already committed.
3. **Hybrid feature-grouped structure** — confirmed by all production-grade B2B SaaS leaders (Stripe/Linear/PostHog/Supabase/Resend); Diataxis is internal-only (AgDR-0144 scope clarification).
4. **Scalar over Redoc/Swagger UI/Stoplight** — modern + "Try it" + embeds as Web Component + reads OpenAPI directly + MIT free-self-host.
5. **Pagefind over Algolia DocSearch** — built-in Starlight, zero backend, free-self-host; Algolia free tier is OSS-only (paid for private B2B SaaS clash AgDR-0003).
6. **i18n separate catalog** — long-form docs prose vs short UI strings = different workflows; Starlight native i18n + Tolgee self-hosted later.
7. **Static files behind Caddy** — zero new infrastructure (AgDR-0103 edge); automatic TLS; built via Forgejo Actions (AgDR-0107).
8. **Implementation timing = per-project business decision** — paved road documents the stack; teams adopt when external customer-facing docs need emerges.
9. **Eliminations**: Docusaurus (React 18 peer dep + Tailwind v4 PostCSS conflicts); Nextra (Next.js Node server contradicts AgDR-0043 SPA-only); MkDocs Material (Python toolchain breaks Node monoculture); Mintlify/GitBook/Document360 (paid SaaS clash AgDR-0003 + vendor lock-in); Diataxis for external (UX confusion, not B2B SaaS leader pattern); Algolia DocSearch (paid for private); Crowdin/Lokalise SaaS (paid).
10. **Zero McKinley innovation token spent**.

## Consequences

### Repository setup (when external docs implemented)

```
docs-site/ # separate from internal /docs (AgDR-0144 Diataxis)
├── astro.config.mjs # Astro + Starlight config
├── src/
│ ├── content/
│ │ ├── config.ts # content collection schema (frontmatter validation)
│ │ └── docs/
│ │ ├── en/
│ │ │ ├── index.mdx # landing
│ │ │ ├── getting-started/
│ │ │ ├── guides/ # feature-grouped (auth, tenants, billing, etc.)
│ │ │ ├── api-reference/ # auto-gen via Scalar from OpenAPI
│ │ │ └── concepts/
│ │ └── fr/ # same tree per locale
│ └── components/
│ └── ApiReference.astro # Scalar Web Component embed
├── public/
└── package.json
```

### Astro Starlight + Tailwind v4 setup

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
 vite: { plugins: [tailwindcss] },
 integrations: [
 starlight({
 title: 'Product Docs',
 defaultLocale: 'en',
 locales: {
 en: { label: 'English' },
 fr: { label: 'Français' },
 },
 social: { github: 'https://github.com/org/repo' }, <!-- # agdr-skip-url-check -->
 sidebar: [
 { label: 'Getting Started', autogenerate: { directory: 'getting-started' } },
 { label: 'Guides', autogenerate: { directory: 'guides' } },
 { label: 'API Reference', link: '/api-reference/' },
 { label: 'Concepts', autogenerate: { directory: 'concepts' } },
 ],
 customCss: ['./src/styles/tailwind.css'],
 }),
 react,
 ],
});
```

### Scalar API reference embed

```astro
---
// src/pages/api-reference.astro
---
<script type="module" src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
<div data-spec-url="/openapi.json"></div>
```

OpenAPI spec served from same domain via build step copying from backend AgDR-0075 generated spec.

### Pagefind search

Built-in Starlight default. Zero config needed — index built at `astro build` automatically. Searchable via top bar UI shipped with Starlight theme.

### i18n workflow

- Markdown files per locale: `src/content/docs/{en,fr}/`
- Initial translation: AI agent ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) generates first French draft from English, human review
- TMS adoption trip wire: translator headcount >2 → adopt **Tolgee self-hosted** (AGPL-3.0, complements AgDR-0051 frontend i18n)
- SEO: Starlight emits hreflang tags automatically per locale

### CI deployment (Forgejo Actions per AgDR-0107)

```yaml
#.forgejo/workflows/docs-deploy.yml
on:
 push:
 branches: [main]
 paths: ['docs-site/**']
jobs:
 build-deploy:
 runs-on: self-hosted
 steps:
 - uses: actions/checkout@v4
 - uses: pnpm/action-setup@v4
 - uses: actions/setup-node@v5
 with: { node-version: 'lts/*', cache: 'pnpm' }
 - run: cd docs-site && pnpm install --frozen-lockfile && pnpm build
 - name: Deploy to Caddy edge
 run: rsync -av docs-site/dist/ user@ovh:/var/www/docs/
```

Caddy serves static files at `docs.product.com` with automatic TLS.

### Internal vs external docs split (clarification)

| Surface | AgDR | Tools |
|---------|------|-------|
| **Internal developer/operator docs** | [AgDR-0144](AgDR-0144-diataxis-as-documentation-structure-framework.md) | Markdown + Diataxis 4-quadrant + GitHub rendering |
| **External customer-facing product docs** | This AgDR (AgDR-0145) | Astro Starlight + Scalar + Pagefind + hybrid feature-grouped + native i18n |
| **In-app help / onboarding** | [AgDR-0146](AgDR-0146-in-app-help-driver-js-component-patterns.md) | driver.js component patterns |

### When to implement

Implementation timing is **per-project business decision**, NOT paved-road concern. Teams adopt this stack when external customer-facing docs need genuinely emerges:
- First paying customer asks for branded docs portal
- Public API ships to external developers
- Integration partner requests reference docs
- i18n customer market opens

### Re-evaluation triggers

- Astro Starlight maintenance stalls or Tailwind v4 integration breaks
- Pagefind can't handle corpus size (>10k pages) → adopt Meilisearch self-hosted
- Translator headcount >2 → adopt Tolgee self-hosted as TMS
- Versioned docs needed (multiple API versions) → evaluate Docusaurus vs Starlight plugin
- Enterprise sales requires SSO-gated docs → evaluate Mintlify Enterprise (paid AgDR-0003 exception or internal tool)
- **The docs generator and the app diverge on a major of the shared bundler (Vite):** keep `docs-site/` a **separate pnpm workspace** (own lockfile) as a **bounded interim** — overrides only apply at a workspace root ([pnpm](https://pnpm.io/settings)), so a separate root cannot inherit the app's `pnpm.overrides`. CVE coverage is provided by the **repo-wide trivy fs scan** (no path filters → it reads `docs-site/pnpm-lock.yaml`) + the sub-workspace's own `pnpm.overrides`; that this divergence is an accepted *piecemeal-migration* interim (not an anti-pattern) is sanctioned by [pnpm catalogs](https://pnpm.io/catalogs), Nx single-version-policy, and Turborepo. **Fold `docs-site` into the root workspace (one lockfile, one Vite major) when the Vite majors reconverge** — i.e. when the docs framework ships stable support for the app's Vite major.

### Migration path if superseded

- Markdown content portable to any static site generator (Docusaurus, Nextra, etc.)
- Astro components rewrite if Starlight abandoned (~1-2 weeks per docs site)
- OpenAPI spec source is unchanged (AgDR-0075)

### OLS reference

OLS ships `docs-site/` (Astro Starlight) as a **separate pnpm workspace** — a **bounded interim**: latest stable Astro (6.4.7) builds on `vite ^7`, while OLS `apps/web` requires Vite 8 (`@vitejs/plugin-react ^6` pins `peerDependencies.vite ^8.0.0`), so the two cannot share a Vite major. Astro 7 (on Vite 8) is in beta (`7.0.0-beta.4`, 2026-06; GA imminent) — **at Astro-7 GA, fold `docs-site` into the root workspace** (one lockfile, Vite 8, inherits root `pnpm.overrides`). CVE coverage meanwhile: the repo-wide trivy fs scan reads `docs-site/pnpm-lock.yaml`, and the sub-workspace carries its own `pnpm.overrides` (PO-validated 2026-06-16; coverage hardening tracked at OLS #627). Vite 7 remains security-maintained (previous-major backports) for the interim.

## Baseline & Deviations

**Baseline:** [Astro Starlight — Getting started + Configuration](https://starlight.astro.build/getting-started/) + [Starlight i18n guide](https://starlight.astro.build/guides/i18n/) + [Scalar API reference docs](https://github.com/scalar/scalar) + [Pagefind docs](https://pagefind.app/docs/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260510075155/https://starlight.astro.build/getting-started/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Information architecture | Starlight examples and the official template default toward a flat or Diataxis-flavored sidebar ("Start here / Reference / etc.") | Hybrid feature-grouped sidebar: `Getting Started` + `Guides` (feature-grouped — Auth/Tenants/Billing/etc.) + `API Reference` + `Concepts` | All production-grade B2B SaaS leaders (Stripe, Linear, PostHog, Supabase, Resend) use feature-grouped; Diataxis is internal-only per AgDR-0144; matches verified market pattern over Starlight default examples |
| API reference rendering | Starlight does not ship an API reference component out of the box; vendor docs leave the choice open | Scalar Web Component embed reading OpenAPI spec from AgDR-0075 | Scalar (MIT) includes a "Try it" console out of the box; Redoc OSS lacks it without paid tier; Stoplight Elements project health uncertain post-SmartBear |
| Search backend | Starlight ships Pagefind as default and documents Algolia DocSearch as an alternative | Pagefind mandatory; Algolia DocSearch and any paid search SaaS rejected | Algolia DocSearch free tier is OSS-only; private B2B SaaS docs pay standard Algolia (clash AgDR-0003); Pagefind static WASM index is zero-backend up to ~10k pages |
| i18n catalog topology | Starlight i18n guide demonstrates a single content tree with locale subdirectories that can share strings with app i18n | Separate catalog from app react-i18next (AgDR-0051); docs-only Markdown tree under `src/content/docs/{en,fr}/` | Long-form Markdown prose and short imperative UI strings have different translators, review cycles, and tooling; mixing pollutes both workflows |
| Hosting | Starlight docs show several deploy targets (Netlify, Vercel, Cloudflare Pages, static hosts) | Static files behind self-hosted Caddy at `docs.product.com` subdomain, built in Forgejo Actions | Reuses AgDR-0103 edge (automatic TLS) and AgDR-0107 CI; zero new infrastructure; aligned with AgDR-0003 free-self-host |

## Artifacts

- This AgDR
- Astro Starlight official: <https://starlight.astro.build>
- Astro Starlight GitHub (MIT): <https://github.com/withastro/starlight>
- Astro Starlight Tailwind v4 plugin: <https://starlight.astro.build/guides/css-and-tailwind/>
- Astro Starlight i18n guide (40+ locales): <https://starlight.astro.build/guides/i18n/>
- Scalar API reference: <https://scalar.com>
- Scalar GitHub (MIT, ~30k stars): <https://github.com/scalar/scalar>
- Pagefind (search built-in Starlight): <https://pagefind.app>
- Tolgee self-hosted (TMS for docs i18n): <https://tolgee.io>
- Distr migration Docusaurus → Starlight: <https://distr.sh/blog/distr-docs>
- Tinybird docs rebuild: <https://www.tinybird.co/blog/new-docs>
- Best documentation frameworks 2026: <https://www.pkgpulse.com/blog/best-documentation-frameworks-2026>
- Three Open-Source API Reference Alternatives (Scalar/Redoc/Elements): <https://apichangelog.substack.com/p/three-open-source-api-reference-alternatives>
- Best OpenAPI Documentation Tools 2026: <https://treblle.com/blog/best-openapi-documentation-tools>
- Mintlify alternatives 2026: <https://ferndesk.com/blog/best-mintlify-alternatives>
- Docusaurus (rejected — React 18 peer dep + Tailwind v4 friction): <https://docusaurus.io>
- Mintlify (rejected — paid SaaS + vendor lock-in clash AgDR-0003): <https://mintlify.com>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) (Tailwind v4 native compat), [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent for initial translation drafts), [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) (Vite — same toolchain as Astro), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (OpenAPI source for Scalar API reference), [AgDR-0103](AgDR-0103-caddy-as-the-edge-reverse-proxy.md) (Caddy edge for static file serving + TLS), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (CI build + deploy), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (free-self-host cost model), [AgDR-0051](AgDR-0051-i18n-stack-react-i18next-icu-bcp-47.md) (frontend i18n — separate catalog from docs), [AgDR-0144](AgDR-0144-diataxis-as-documentation-structure-framework.md) (internal dev docs Diataxis — distinct surface from external product docs)
- OLS reference: OLS — OLS has no external customer-facing product docs site. Paved road introduces this stack as canonical pattern.
