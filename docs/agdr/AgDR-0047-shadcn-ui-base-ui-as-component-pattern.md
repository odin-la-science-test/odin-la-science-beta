---
id: AgDR-0047
timestamp: 2026-05-06T09:00:00Z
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
    config: templates/frontend/apps/web/components.json
    sha256: 2869a7c432bedb4f586ce1652e98db28f80db0ed420eb2f06544474c538a312f
---

# shadcn/ui (with Base UI primitives) as the React UI component pattern

> In the context of a React + Tailwind paved-road needing a component library pattern that allows local customization, where shadcn/ui with Base UI primitives is copy-paste-not-package 2026 pattern, I decided shadcn/ui as the React UI component pattern, to achieve local-source components plus accessible primitives, accepting copy-paste maintenance over package upgrades.

## Context

- **Frontend stack already fixed**: React 19 ([AgDR-0041](AgDR-0041-react-as-frontend-framework.md)) + TypeScript strict ([AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)) + Vite ([AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md)) + Tailwind CSS v4 ([AgDR-0042](AgDR-0042-tailwind-as-css-framework.md)) + React Router 7 SPA ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md), [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md)). UI component library choice must work with this stack.
- **Use cases for UI components on the paved road**:
 - Forms (input, label, select, combobox, multi-select, checkbox, radio, switch, slider, date picker)
 - Overlays (dialog, popover, dropdown menu, tooltip, command palette)
 - Navigation (tabs, accordion, menubar, breadcrumb)
 - Data display (card, table, badge, avatar, skeleton, alert, separator)
 - Feedback (toast, progress, spinner)
 - Layout (sheet, resizable, scroll area)
- **Empirical 2026 data on adoption** (modern React+Tailwind B2B SaaS):
 - **Cal.com** (NestJS+Next.js, 38k stars) → uses shadcn/ui, active contributor
 - **Documenso** (DocuSign open-source alternative, 12k stars) → uses shadcn/ui
 - **Vercel** + **v0.dev** (Vercel's AI UI generator) → outputs shadcn/ui by default
 - **Supabase studio** → uses shadcn/ui
 - **Plane** (project management, 35k stars) → migration to shadcn issue #6972
 - **Twenty** (CRM, 30k+ stars) → Material UI (chose enterprise pattern)
 - **Novu** (notifications, 35k+ stars) → Material UI for dashboard
 - **Stripe Dashboard / Linear / Notion / GitHub / GitLab** → custom design system at scale (Pajamas for GitLab, Primer for GitHub) — not applicable to a paved road template
- **shadcn metric dominance**:
 - **~105k GitHub stars** (vs Mantine 28k, Chakra v3 38k, MUI 96k, Ant Design 94k)
 - **~560k weekly npm downloads** of related packages (`@radix-ui/*` + companion libs)
 - **"Default UI lib of LLMs"** ([Obra Studio 2025](https://www.obra.studio/blog/2025/05/26/what-is-shadcn-ui/)) — v0, Claude, ChatGPT all output shadcn natively → AI-tooling-native code generation accelerates paved-road development
- **Primitive layer choice (Radix vs Base UI vs others)**:
 - **Radix UI** (~130M monthly downloads, original primitive layer for shadcn) — **maintenance slowdown post-WorkOS acquisition** in 2024; original co-creator publicly called Radix a "liability" for serious projects; commit cadence visibly slowing per [Mashuk Tamim analysis](https://dev.to/mashuktamim/is-your-shadcn-ui-project-at-risk-a-deep-dive-into-radixs-future-45ei). Vendor concentration risk (single SSO vendor — WorkOS — controls foundation of half the React ecosystem)
 - **Base UI v1.0 (December 2025)** — built by ex-Radix + MUI + Floating UI authors, single `@base-ui/react` dep (vs Radix's many `@radix-ui/react-*` packages), multi-vendor funded (Floating UI sponsors, Vercel ecosystem), normal `npm update` semantics. **shadcn officially added Base UI as a Radix swap in CLI January 2026** ([shadcn changelog Jan 2026](https://ui.shadcn.com/docs/changelog/2026-01-base-ui))
 - **Other primitives** (Ariakit, Headless UI Stencil, Ark UI / Zag.js): smaller communities, less shadcn ecosystem alignment
- **Why every alternative UI library was eliminated**:
 - **MUI / Material UI** (96k stars, 5M weekly downloads — most installed) → ships own Emotion styling engine, **fundamentally incompatible with Tailwind v4** (you'd run two styling systems); Material aesthetic = "Google product" branding hostile to European B2B SaaS; bundle size still heavy in 2026 (DataGrid alone ~90kb gzipped per [PageSpeedFix](https://www.pagespeedfix.com/blog/mui-material-ui-performance/)); migrations AWAY from MUI shrink bundles 40-50% per [Makers Den 2025 benchmark](https://makersden.io/blog/react-ui-libs-2025-comparing-shadcn-radix-mantine-mui-chakra)
 - **Mantine v8** (28k stars) → own CSS engine, **friction documented with Tailwind v4** ([Mantine help — third-party styles](https://help.mantine.dev/q/third-party-styles)); single-maintainer dominated (Vitaly Rtishchev — bus factor risk); v8 was a rough breaking release with no codemods
 - **Chakra UI v3** (38k stars) → full rewrite on Ark UI + Panda CSS; some teams migrated AWAY to MUI rather than do v2→v3 ([toksta review](https://www.toksta.com/products/chakra-ui)); doubles up Panda CSS on Tailwind v4 = architecturally redundant
 - **Ant Design** (94k stars, 1.6M weekly downloads — Asia-driven) → Chinese-enterprise aesthetic hostile to European B2B SaaS branding; React 19 was retrofitted via patch lib `@ant-design/v5-patch-for-react-19`; bundle heavy; localization-first but RGPD data-handling concerns deserve scrutiny
 - **Headless UI (Tailwind Labs)** → too thin: no Combobox, no DatePicker, no Command Palette, no DataTable; would force bolting on 4 other libraries → same surface area as Radix anyway, more dependencies
 - **Catalyst (Tailwind Labs paid)** → $299, NON-OSI license forbidding redistribution → fails our `license_osi: true` constraint outright; HN consensus "shadcn is more polished, complete, and free — no reason to pay" ([HN 40063853](https://news.ycombinator.com/item?id=40063853)); still labeled "preview" in 2026
 - **React Aria Components (Adobe, Apache-2.0)** → strongest a11y guarantees in the category (Adobe accessibility research, battle-tested in Adobe Spectrum and government/healthcare deployments) but **enormous API surface, steep learning curve, enterprise-Adobe feel, larger bundle than Ariakit/Base UI** at comparable feature sets ([GH discussion #5636](https://github.com/adobe/react-spectrum/discussions/5636)); **kept as documented selective-use target for high-stakes a11y compliance flows** (auth, billing, account settings) where shadcn's Radix/Base UI a11y is insufficient for SOC2 audit
 - **Park UI / Origin UI / others** → too niche, smaller communities, unproven at scale
- **2026 ecosystem signals (cross-checked, multiple independent agents)**:
 - shadcn/ui v3.x line in 2026, MIT licence, dual primitive support (Radix legacy + Base UI new) since Jan 2026
 - Base UI v1.0 (Dec 2025) actively shipping, multi-vendor funded
 - Tailwind v4 (Jan 2025) → CSS-first `@theme` config natively compatible with shadcn (vs MUI/Mantine/Chakra collision)
 - React 19 (2024) → shadcn first-class native, MUI/Ant retrofitted via patches
- **Documented shadcn trade-offs (acknowledged honestly)** — the 4 well-known criticisms:
 1. **Silent fork problem** — `npx shadcn add <component>` overwrites local customization without warning. [Leonardo Montini — What I don't like about shadcn](https://leonardomontini.dev/shadcn-ui-use-with-caution/), [RedMonk — Revenge of Copypasta](https://redmonk.com/kholterhoff/2025/04/22/ui-component-libraries-shadcn-ui-and-the-revenge-of-copypasta/)
 2. **No central `npm update` for component code** — when shadcn ships a bugfix, you manually re-run CLI per affected component
 3. **Drift across multiple projects** — each `npx shadcn add` is a snapshot, projects diverge over time
 4. **SBOM / SOC2 auditing burden** — copied components are application code, not tracked dependencies
- **Mitigations adopted** (documented in Consequences):
 - Mandatory git diff inspection in CI for `src/components/ui/**` changes
 - Team rule: never `npx shadcn add <component>` blindly without checking if file is locally customized
 - Quarterly audit of shadcn changelog vs forked components
 - `SHADCN_VERSION_AT_COPY` comment header in each `src/components/ui/*.tsx` file
 - Paved-road template "blessed components snapshot" in `templates/components-ui/` synced quarterly to reduce cross-project drift
 - Renovate (AgDR-0110) still tracks Radix/Base UI underlying for transitive CVE feed

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **shadcn/ui + Base UI primitives** | 2026 empirical industry standard for modern React+Tailwind B2B SaaS (Cal.com, Documenso, Vercel, v0.dev, Supabase, Plane); ~105k GitHub stars, ~560k weekly npm dl; **"default UI lib of LLMs"** = AI-tooling-native code generation; native Tailwind v4 + React 19 (zero friction); near-zero runtime bundle; full git-auditable component source; MIT/OSI; Base UI primitive avoids Radix WorkOS slowdown risk; first-class Form integration with react-hook-form + Zod | **Silent fork problem** (mitigated by mandatory CI git-diff + team discipline); **no central npm update for component code** (mitigated by quarterly changelog audit); **cross-project drift** (mitigated by paved-road template snapshot); **SBOM burden** (mitigated by SHADCN_VERSION_AT_COPY headers + Semgrep scans) |
| shadcn/ui + Radix primitives (legacy default) | Same as above + larger battle-tested ecosystem (~130M monthly Radix downloads) | **Radix maintenance slowdown post-WorkOS acquisition**, original maintainers departed, vendor concentration risk on a single SSO company → eliminated |
| Base UI alone (without shadcn copy-paste) | Single auditable dep with `npm update`, no silent fork problem, multi-vendor funded | **Loses all shadcn advantages**: AI tooling generates shadcn not Base UI primitives, no Form integration, you write your own ~30 styled wrappers from scratch (Button, Input, Card, Dialog, Combobox, etc.) — duplicates effort that shadcn eliminates; goes against the dominant 2026 pattern |
| MUI / Material UI | Most installed (5M weekly downloads), mature, MIT, full feature set | **Fundamentally incompatible with Tailwind v4** (own Emotion engine = two styling systems); Material aesthetic = wrong branding for European B2B SaaS; bundle heavy (40-50% reduction documented when migrating AWAY); v4→v5 migration trauma; not aligned with modern React+Tailwind ecosystem |
| Mantine v8 | Batteries-included (~120 components), strong DX, MIT, React 19 compatible | **Friction with Tailwind v4** (own CSS engine collision documented); single-maintainer bus factor; v8 was a rough breaking release without codemods |
| Chakra UI v3 | Full rewrite on Ark UI + Panda CSS, MIT | **Customers migrated AWAY to MUI** rather than do v2→v3 migration; doubling Panda CSS on Tailwind v4 = architecturally redundant; rough rewrite churn still being absorbed in 2026 |
| Ant Design | Most stars in Asia-driven space, MIT | Chinese-enterprise aesthetic = wrong B2B SaaS branding for European market; React 19 retrofitted via patch; bundle heavy |
| Headless UI (Tailwind Labs) | Tailwind-first, MIT | **Too thin**: no Combobox, no DatePicker, no Command Palette, no DataTable; forces bolting on 4 other libraries |
| Catalyst (Tailwind Labs paid) | Source-provided like shadcn but officially supported by Tailwind Labs | **Non-OSI license** ($299, no redistribution) → fails `license_osi: true` constraint; still labeled "preview" in 2026; HN consensus "shadcn is better and free" |
| React Aria Components (Adobe) | Strongest a11y in category (battle-tested in Adobe Spectrum, government, healthcare); Apache-2.0 | Enormous API surface, steep learning curve, enterprise-Adobe feel, larger bundle; **kept as documented selective-use target for high-stakes a11y compliance flows** |
| Park UI / Origin UI / Ariakit / others | Smaller alternatives | Too niche, smaller communities, unproven at scale |
| Custom design system from scratch | Full control, perfect fit | **Not applicable to a paved-road template**: only Stripe/Linear/Notion-scale orgs justify this investment; reinventing primitives is wasted effort |

## Decision

Chosen: **shadcn/ui as the UI component scaffolding pattern, with Base UI v1+ as the primitive layer (replacing the historical Radix default at `npx shadcn init` time)**, because (1) **2026 empirical industry standard for modern React+Tailwind B2B SaaS** — Cal.com, Documenso, Vercel + v0.dev, Supabase, Plane all converge on shadcn; ~105k stars, ~560k weekly npm downloads, "default UI lib of LLMs" with the largest AI-tooling training-data surface; (2) **only library that is fully native to our fixed stack** — React 19 + Tailwind v4 + Vite; every alternative ships its own styling engine (MUI Emotion / Mantine own CSS / Chakra Panda / Ant own less+cssinjs) that fundamentally collides with Tailwind v4 → choosing them = running two styling systems; (3) **near-zero runtime bundle** — components live in our repo, no library imports = no MUI 90kb DataGrid surprise, no Mantine theme runtime, no Chakra Panda extraction step; (4) **full git-auditable source** for every component → SOC2-friendly (every line of Button.tsx is reviewable in PR vs MUI black-box compiled); (5) **Base UI primitive layer chosen over Radix** because Radix maintenance slowed post-WorkOS acquisition (original maintainers departed, vendor concentration risk), Base UI v1.0 (Dec 2025) by ex-Radix+MUI+Floating UI authors is the actively-funded multi-vendor replacement, shadcn officially supports Base UI swap since Jan 2026 → use the actively-shipping primitive; (6) **AI tooling massively favors shadcn** — v0/Claude/ChatGPT output shadcn directly = paved-road development accelerates with AI assistance (relevant since the paved road is itself developed with AI agents per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)); (7) **MIT licence + Base UI MIT licence** — OSI clean, no rug-pull risk; (8) **MUI eliminated** by Tailwind v4 incompatibility + branding + bundle; **Mantine/Chakra eliminated** by Tailwind v4 friction + breaking-release churn; **Ant Design eliminated** by aesthetic + React 19 retrofit; **Headless UI eliminated** by component-set thinness; **Catalyst eliminated** by non-OSI license; **React Aria eliminated as default** by API complexity + bundle (kept as documented selective-use target for high-stakes a11y compliance); **Base UI alone eliminated** because it loses all shadcn advantages (AI tooling, Form integration, Tailwind-styled defaults) without solving the underlying problems; (9) **trade-offs accepted with documented mitigations**: silent fork problem (mandatory CI git-diff + team discipline), no central `npm update` for component code (quarterly changelog audit + Renovate on underlying Radix/Base UI), cross-project drift (paved-road template snapshot + quarterly sync), SBOM/SOC2 burden (SHADCN_VERSION_AT_COPY headers + Semgrep scans).

This AgDR fixes the **UI component scaffolding pattern AND the primitive layer choice** (shadcn/ui CLI + Base UI primitives). The forms library (`react-hook-form`) is decided in companion [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) since it is a distinct tool with its own role, even though shadcn's `Form` component integrates first-class with it. Detailed configuration (component selection per project, theme tokens, dark mode, custom variants, paved-road template `templates/components-ui/` snapshot governance) follows the **official shadcn/ui documentation** + **Base UI documentation** at implementation time.

## Consequences

- All paved-road frontend projects use **shadcn/ui** (current stable major) via `npx shadcn init` with **Base UI primitives** selected (not Radix), and `tailwind.config` aligned with shadcn's CSS-variable theme.
- **Components copied into `src/components/ui/`** as needed via `npx shadcn add <component>`. The paved-road template ships a baseline set: `button`, `input`, `label`, `select`, `combobox`, `checkbox`, `radio-group`, `switch`, `dialog`, `alert-dialog`, `dropdown-menu`, `popover`, `tooltip`, `tabs`, `card`, `badge`, `avatar`, `skeleton`, `alert`, `separator`, `toast`, `form` (the react-hook-form integration component), `command` (command palette), `sheet` (slide-over), `table` (with TanStack Table headless logic), `progress`.
- **Mandatory operational discipline** (mitigates the 4 documented shadcn trade-offs):
 - **CI git-diff inspection on `src/components/ui/**`** — any PR that touches a shadcn-copied component must show the diff explicitly in PR review (no silent overwrites)
 - **Team rule: never `npx shadcn add <component>` blindly** — always check if the file exists locally and is customized (`grep -l "MODIFIED FROM SHADCN" src/components/ui/<component>.tsx` if convention used) before re-adding
 - **Quarterly shadcn changelog audit** — operator reviews shadcn release notes and identifies any forked components needing manual merge
 - **`SHADCN_VERSION_AT_COPY` comment header** in each `src/components/ui/*.tsx` file documenting source version + date copied (e.g. `// shadcn-version-at-copy: 3.2.1, 2026-05-15`)
 - **Quarterly Semgrep scan** on `src/components/ui/**` for known vulnerability patterns inherited from shadcn upstream
 - **Paved-road template `templates/components-ui/`** snapshot — versioned in the paved-road repo as the "blessed baseline" for new projects; synced quarterly to reduce cross-project drift
- **Theme tokens**: shadcn CSS-variable theme aligned with Tailwind v4 `@theme` directive. Default `slate` base color (matches OLS pattern). Dark mode toggled via `class` strategy on `<html>`.
- **Form integration**: shadcn's `<Form>` component is built on `react-hook-form` ([AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md)) + Zod ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) — first-class trio used everywhere forms are needed.
- **Data tables**: shadcn ships table primitives but real data grids use **TanStack Table** (headless) — paved-road convention is `shadcn table` for simple displays, `TanStack Table` for sorting/filtering/pagination. Documented in the paved-road frontend conventions (separate from this AgDR).
- **High-stakes a11y compliance flows** (auth flow, billing form, account settings, RGPD consent) → **selectively use React Aria Components** instead of shadcn Base UI components if SOC2 audit specifically flags the underlying primitive's a11y. Documented as the explicit escape hatch.
- **Upgrade path Radix → Base UI** for projects already on Radix-based shadcn: use shadcn CLI's official `--primitives base-ui` option per [shadcn Jan 2026 changelog](https://ui.shadcn.com/docs/changelog/2026-01-base-ui), migrate component-by-component, validate a11y with axe-core in tests.
- **Bundle impact monitoring**: Lighthouse CI ([AgDR-0142](AgDR-0142-lighthouse-ci-as-performance-budget-enforcement.md)) tracks JS bundle size; shadcn's near-zero footprint means most JS budget goes to React + app code.
- **Dependency tracking**: Renovate ([AgDR-0110](AgDR-0110-renovate-as-dependency-update-tool.md)) tracks Base UI + react-hook-form + zod underlying — provides CVE feed for the layer below shadcn-copied components.
- **Detailed configuration** follows the **official shadcn/ui documentation** + **Base UI documentation** at implementation time.
- **Re-evaluation triggers** for moving to a different UI library:
 - **shadcn drops Base UI primitive support** (currently dual Radix + Base UI) and forces choice → re-evaluate at the inflection
 - **Base UI v1 stalls** or maintainers disengage → reconsider Radix continuation OR migrate to Ariakit / Headless UI as primitive
 - **The entire frontend ecosystem pivots away from copy-paste model** (e.g. shadcn community itself adopts npm package distribution) → reconsider pattern
 - **A high-profile SOC2 audit failure** specifically blames shadcn's a11y in our codebase → migrate critical components to React Aria Components
 - **Tailwind v4 introduces breaking changes** that shadcn cannot adapt to within reasonable time → reconsider whole stack including styling
 - **AI tooling (v0, Claude, ChatGPT) shifts default output** to a different library → re-evaluate ecosystem alignment
 - **MUI / Mantine / Chakra ship Tailwind-native versions** that eliminate the styling collision → reconsider
- **Migration path** if superseded: shadcn components are plain TS+JSX in our repo. Migration to MUI = rewrite affected components, deeper than swapping a library. Migration to Base UI alone = remove shadcn-copied wrappers, write thin Tailwind wrappers around Base UI directly. **Bounded migration, weeks not months for a typical paved-road project.**

## Baseline & Deviations

**Baseline:** [shadcn/ui documentation](https://ui.shadcn.com/docs) + [shadcn changelog Jan 2026 (Base UI support)](https://ui.shadcn.com/docs/changelog/2026-01-base-ui) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514213225/https://ui.shadcn.com/docs
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Primitive layer | shadcn CLI still defaults to Radix; Base UI is a documented swap option as of Jan 2026 | Base UI v1+ selected at `npx shadcn init` (not Radix) | Radix maintenance slowdown post-WorkOS acquisition + vendor concentration risk; Base UI is the actively-funded multi-vendor replacement |
| Provenance discipline on copied components | shadcn docs say components live in your repo; no provenance/audit convention prescribed | Mandatory `SHADCN_VERSION_AT_COPY` header comment in each `src/components/ui/*.tsx`, CI git-diff inspection on `src/components/ui/**`, quarterly Semgrep scan of forked components, paved-road template `templates/components-ui/` blessed snapshot synced quarterly | SBOM/SOC2 auditing burden (copied components are application code not tracked deps) requires explicit provenance vendor docs do not impose |
| High-stakes a11y compliance flows | shadcn relies on Radix/Base UI a11y semantics uniformly | Selectively swap to React Aria Components for auth flow, billing form, account settings, RGPD consent if SOC2 audit specifically flags the underlying primitive's a11y | shadcn's primitive a11y is sufficient for most surfaces but documented as not enterprise-Adobe-grade; explicit escape hatch for SOC2-blocking flows |
| Re-add discipline | shadcn CLI silently overwrites local customization on `npx shadcn add` | Team rule "never `npx shadcn add` blindly without checking local customization" + quarterly changelog audit | Vendor tool's "silent fork" footgun is well-documented; paved road formalizes the mitigation as policy rather than relying on individual judgement |

## Artifacts

- This AgDR
- shadcn/ui official site: <https://ui.shadcn.com>
- shadcn/ui GitHub (MIT): <https://github.com/shadcn-ui/ui>
- shadcn/ui changelog Feb 2026 (unified Radix package): <https://ui.shadcn.com/docs/changelog/2026-02-radix-ui>
- shadcn/ui changelog Jan 2026 (Base UI primitive support added): <https://ui.shadcn.com/docs/changelog/2026-01-base-ui>
- Base UI official site: <https://base-ui.com>
- Base UI GitHub (MIT, multi-vendor funded): <https://github.com/mui/base-ui>
- shadcn × react-hook-form Form component docs: <https://ui.shadcn.com/docs/forms/react-hook-form>
- PkgPulse 2026 — shadcn vs Base UI vs Radix: <https://www.pkgpulse.com/guides/shadcn-ui-vs-base-ui-vs-radix-components-2026>
- LogRocket — shadcn/ui adoption guide: <https://blog.logrocket.com/shadcn-ui-adoption-guide/>
- Obra Studio 2025 — What is shadcn/ui (default UI lib of LLMs): <https://www.obra.studio/blog/2025/05/26/what-is-shadcn-ui/>
- Mashuk Tamim — Is your Shadcn project at risk? (Radix WorkOS slowdown): <https://dev.to/mashuktamim/is-your-shadcn-ui-project-at-risk-a-deep-dive-into-radixs-future-45ei>
- Documented shadcn trade-offs (acknowledged honestly):
 - Leonardo Montini — What I don't like about shadcn: <https://leonardomontini.dev/shadcn-ui-use-with-caution/>
 - RedMonk — Revenge of Copypasta: <https://redmonk.com/kholterhoff/2025/04/22/ui-component-libraries-shadcn-ui-and-the-revenge-of-copypasta/>
 - Design Systems Collective — shadcn at enterprise scale: <https://www.designsystemscollective.com/why-shadcn-ui-struggles-at-enterprise-scale-9f7416f3af3f>
- Adopter references:
 - Cal.com (NestJS+Next.js, active shadcn contributor): <https://github.com/calcom/cal.com>
 - Documenso (DocuSign OSS alternative): <https://github.com/documenso/documenso>
 - v0.dev (Vercel's AI UI generator outputting shadcn): <https://v0.dev>
 - Plane migration to shadcn issue: <https://github.com/makeplane/plane/issues/6972>
- Alternatives considered + eliminated:
 - MUI bundle size guide: <https://mui.com/material-ui/guides/minimizing-bundle-size/>
 - Mantine third-party styles caveats (Tailwind friction): <https://help.mantine.dev/q/third-party-styles>
 - Chakra UI v3 review (customers migrated to MUI): <https://www.toksta.com/products/chakra-ui>
 - React Aria Why: <https://react-spectrum.adobe.com/react-aria/why.html>
 - Tailwind Plus Catalyst (paid, non-OSI): <https://tailwindcss.com/plus>
- Independent benchmark — Makers Den 2025 React UI libs: <https://makersden.io/blog/react-ui-libs-2025-comparing-shadcn-radix-mantine-mui-chakra>
- 2026 ranking — Untitled UI: <https://www.untitledui.com/blog/react-component-libraries>
- Related decisions: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19), [AgDR-0042](AgDR-0042-tailwind-as-css-framework.md) (Tailwind v4), [AgDR-0024](AgDR-0024-vite-as-frontend-bundler.md) (Vite), [AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md) (SPA), [AgDR-0044](AgDR-0044-react-router-7-as-client-router.md) (React Router 7), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict), [AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod — used by shadcn Form), [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) (react-hook-form — companion forms layer)
- OLS reference: OLS (OLS uses shadcn/ui style "default" baseColor "slate" with Radix primitives wrapped in `src/components/ui/` — paved road continues shadcn pattern but switches primitive layer to Base UI; OLS migration optional and out of scope)
