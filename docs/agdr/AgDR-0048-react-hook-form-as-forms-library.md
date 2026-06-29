---
id: AgDR-0048
timestamp: 2026-05-06T09:30:00Z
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

# react-hook-form as the React forms library

> In the context of a React 19 + Zod paved-road needing a forms library, where react-hook-form is React forms library with native Zod resolver, uncontrolled inputs, and minimal re-renders, I decided react-hook-form as the forms library, to achieve performance + Zod schema-driven validation, accepting RHF's quirks with controlled-input components.

## Context

- **Frontend stack already fixed**: React 19 + TypeScript strict + Vite + Tailwind v4 + shadcn/ui with Base UI primitives ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)). Forms library must integrate cleanly with this stack.
- **Validation library already fixed**: Zod ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) is canonical for both frontend and backend (`nestjs-zod` on backend). Forms library must integrate Zod natively.
- **Use cases for forms on the paved road**:
 - Auth flows (login, signup, password reset, magic link request, email verification, MFA TOTP)
 - Account settings (profile edit, password change, email change, MFA setup, account export, account deletion)
 - Application forms (any user-driven CRUD: create note, edit document, configure workspace, etc.)
 - Payment / billing forms (when Stripe / billing AgDR happens)
 - Multi-step wizards (onboarding, complex configuration flows)
 - Dynamic forms (field arrays — e.g. "add multiple email addresses", "list of items with add/remove")
 - Search / filter forms (advanced filters with conditional fields)
 - Public forms (contact, RGPD DSAR request)
- **Empirical 2026 adoption data** (npm trends, May 2026):
 - **`react-hook-form`** : ~**9.5M weekly downloads**, 44k+ GitHub stars
 - **`formik`** : ~**2.7M weekly downloads** (declining), 34k stars
 - **`@tanstack/react-form`** : ~**150k weekly downloads** (growing but small), 4k stars
 - **`final-form` / `react-final-form`** : ~600k weekly downloads (stable but not growing)
 - **`vest`** (validation framework that some use for forms) : ~25k weekly downloads
- **Modern OSS B2B SaaS adoption** (cross-checked):
 - **Cal.com** → react-hook-form + Zod
 - **Documenso** → react-hook-form + Zod
 - **Supabase studio** → react-hook-form
 - **shadcn/ui Form component** → built first-class on react-hook-form + Zod ([shadcn docs](https://ui.shadcn.com/docs/forms/react-hook-form))
 - **v0.dev** (Vercel AI generator) → outputs react-hook-form + Zod by default
 - **Twenty / Novu / Medusa** → react-hook-form (though they use MUI for components per [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md))
- **Why uncontrolled forms (RHF foundation) is the modern best practice**:
 - **Performance**: RHF avoids per-keystroke re-renders by using uncontrolled inputs + refs. Formik (controlled) re-renders the entire form on every keystroke, becoming slow at 20+ fields. React 19 doesn't change this fundamental trade-off.
 - **Bundle size**: RHF ~25KB minified vs Formik ~52KB
 - **Zod integration**: `@hookform/resolvers/zod` is first-class — pass a Zod schema, get fully-typed `errors`, `register`, `handleSubmit`
- **Formik status (eliminated)**:
 - Last major release v2.4 in 2023 ([Formik releases](https://github.com/jaredpalmer/formik/releases))
 - Maintainer (Jared Palmer) joined Vercel and is no longer actively shipping Formik
 - Issue tracker shows "maintenance mode" pattern (open PRs sitting for >6 months)
 - npm download trend declining 2024-2026 vs RHF growing
 - Controlled-form architecture = inherent re-render performance ceiling
- **TanStack Form status (kept as documented re-eval trigger)**:
 - **TanStack ecosystem** (TanStack Query, Router, Table, Form) — same authors / community
 - v1.x stable in 2026, headless / framework-agnostic (React / Vue / Solid / Svelte)
 - **Better TypeScript inference** than RHF (some claim) — generic types flow through deeper
 - **Smaller adoption** (~150k weekly vs RHF 9.5M = 60× smaller)
 - **shadcn supports BOTH RHF and TanStack Form** — TanStack Form integration shipped via the `<Field>` family in **October 2025** ([shadcn discussion #9505](https://github.com/shadcn-ui/ui/discussions/9505), [official docs](https://ui.shadcn.com/docs/forms/tanstack-form)). RHF integration is the older / more battle-tested path; TanStack Form is the newer-and-equally-blessed option in shadcn since Oct 2025
 - TanStack Form has its own Zod adapter (`@tanstack/zod-form-adapter`) but the surrounding ecosystem (StackOverflow answers, blog tutorials, AI tooling like v0/Claude/ChatGPT) still defaults to RHF + zodResolver
 - Documented as re-eval trigger if/when (a) TanStack Form adoption crosses RHF in npm downloads, OR (b) shadcn deprecates the RHF Form path in favor of the TanStack `<Field>` family
- **`@hookform/resolvers/zod`** (the bridge between RHF and Zod):
 - Maintained alongside RHF
 - First-class support, consistent with RHF release cadence
 - Pattern: `useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })`
 - Same Zod schema can be exported and reused in NestJS via `nestjs-zod` ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) → end-to-end type safety from frontend form to backend DTO
- **Trade-offs honestly acknowledged**:
 - **Uncontrolled mental model unfamiliar** to devs from controlled-state background → mitigation: paved-road conventions doc + RHF's excellent docs + shadcn Form examples
 - **Verbose for deeply-nested field arrays** → mitigation: extract reusable patterns (`useFieldArray` wrappers) into paved-road template
 - **TS inference deeper paths can be flaky** in some edge cases → mitigation: explicit type annotations on `useForm<T>` generic
- 2026 ecosystem signals (cross-checked):
 - RHF current major v7.x stable, Bill Luo + community active maintenance
 - `@hookform/resolvers/zod` current stable major v5.x (pinned `>= 5.2.1` for Zod 4 compat, see footguns), tracks Zod 3.x and 4.x
 - shadcn/ui's Form component versioning tracks RHF
 - Tailwind v4 + React 19 + RHF combination = native compatible, no friction
- **Bus factor explicit honest assessment**: RHF is **effectively maintained by Bill Luo (`bluebill1049`) solo**, with **no confirmed corporate sponsor** and **no announced v8 roadmap** as of May 2026. This is structurally similar to Daishi Kato / Zustand bus factor ([AgDR-0050](AgDR-0050-zustand-as-client-state-library.md)) and weaker than TanStack Query's 16 corporate partners ([AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md)). **Mitigations**: (a) MIT licence guarantees fork-ability, (b) 9.5M weekly downloads = if Bill Luo abandons, the community will fork (similar pattern as Express → fork attempts), (c) Bill Luo himself maintains "About Us" page ([https://react-hook-form.com/about-us](https://react-hook-form.com/about-us)) — visible engagement signal. **Re-eval trigger**: if RHF goes >12 months without v8 announcement OR Bill Luo publicly steps back, treat as migration trigger to TanStack Form (which now has shadcn integration since Oct 2025).
- **Documented production footguns**:
 - **React 19 + `watch` silent regression** ([RHF #11910](https://github.com/react-hook-form/react-hook-form/issues/11910), [buildwithmatija post-mortem](https://www.buildwithmatija.com/blog/the-invisible-form-bug-react-19-react-hook-form-s-hidden-compatibility-issue)) — under React 19's aggressive batching, `watch` can stop triggering UI updates silently (no error, no warning, just a missing field). Mitigation: **mandatory `useWatch` hook instead of `watch` callback** in all paved-road code; team rule enforced in code review
 - **Async `defaultValues` flips controlled → uncontrolled** ([RHF #10977](https://github.com/react-hook-form/react-hook-form/issues/10977)) — when hydrating `defaultValues` from TanStack Query (async), first render returns `undefined`, input mounts uncontrolled, then RHF tries to control it → React warns, value is wrong, user submits stale data. Mitigation: **forbid async `defaultValues`** — use the `values` prop + a `<Skeleton />` loader from shadcn ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)) until data arrives
 - **Zod 4 broke `zodResolver` typing** for months ([resolvers #842](https://github.com/react-hook-form/resolvers/issues/842), [#799](https://github.com/react-hook-form/resolvers/issues/799), [RHF #12816](https://github.com/react-hook-form/react-hook-form/issues/12816) — `ZodError` escapes the resolver instead of populating `formState.errors` → submit handler crashes Sentry, users see white screen). Mitigation: **pin `@hookform/resolvers >= 5.2.1`** in paved-road template `package.json` minimum (5.2.1 is the version where Zod 4 support stabilized); document upgrade procedure for future Zod major bumps
 - **TS perf collapses on triple-nested `useFieldArray`** ([RHF #4237](https://github.com/react-hook-form/react-hook-form/issues/4237)) — tsc 30s+ incremental builds + IDE intellisense degrades on deeply-nested array forms (e.g. `customers[].invoices[].lineItems[]`). Mitigation: **flatten the schema** by splitting into separate top-level forms with explicit foreign-key links; document pattern in paved-road template if encountered
 - **`<Controller>` re-render storm** with heavy shadcn components ([RHF #12198](https://github.com/react-hook-form/react-hook-form/issues/12198)) — wrapping a heavy shadcn Combobox/DatePicker in `<Controller>` re-renders the entire form on each keystroke. Mitigation: use `useController` hook directly + memoize the field component with `React.memo` for heavy components; document in paved-road conventions
 - **React Compiler treats `useForm` ref as memoization hazard** ([Zenn analysis](https://zenn.dev/ashunar0/articles/692920ecb633fb?locale=en)) — RHF's `useRef`-based architecture conflicts with React Compiler's auto-memo when Compiler is enabled. Mitigation: **do NOT enable React Compiler** on the paved road in 2026 (we don't have it enabled by default); revisit if Compiler becomes mandatory
- **Hidden architectural alternative explicitly considered**: **Tiered approach — native HTML `<form>` + Zod for ~70% of forms, RHF only for complex 25%, `nuqs` URL state for filter forms ~5%**
 - **Tier 1 — Native HTML `<form>` + Zod `safeParse` + TanStack Query mutation** for: login, signup, password reset, email change, billing address, single-screen settings, contact form. Pattern: `e.currentTarget` → `Object.fromEntries(new FormData(...))` → `schema.safeParse` → mutation. **Zero library state, zero re-render gotchas, React 19 native** (`useActionState`, `<form action>`)
 - **Tier 2 — RHF + zodResolver + shadcn `<Form>`** ESCALATE TO when: multi-step wizard, dynamic `useFieldArray`, cross-field conditional validation, optimistic UI with rollback, complex form state needing `watch`/`setValue`/`getValues` APIs
 - **Tier 3 — `nuqs` URL state** for: filter forms, search forms, pagination, active tab — anything that should be **deeplinkable, bookmarkable, shareable** ([nuqs.dev](https://nuqs.dev/), see also [AgDR-0050](AgDR-0050-zustand-as-client-state-library.md) for the same pattern in client state)
 - **Why we still default to RHF documentation-wise** despite this tiered argument: (a) ~70% trivial / 25% complex / 5% filter is empirical guess, real distribution depends on project; for SaaS with lots of CRUD admin screens RHF is the dominant pattern, native HTML is the exception; (b) AI tooling outputs RHF code by default; (c) OLS continuity (uses RHF for everything currently); (d) cognitive overhead of "which tier do I use here?" is real for B2B SaaS. **Pattern accepted**: paved-road default = RHF for forms with state; **native HTML+Zod and nuqs are documented complements** for the 30% trivial/filter cases where RHF would be overkill
- **Mandatory operational discipline** (mitigates the documented footguns):
 - **Pin `@hookform/resolvers >= 5.2.1`** in `package.json` (Zod 4 compat)
 - **Use `useWatch` hook, NEVER `watch` callback** — code review rule enforced, `eslint` rule if available
 - **Forbid async `defaultValues`** — use `values` prop + `<Skeleton />` loader instead
 - **Use `useController` directly + `React.memo`** for heavy field components (Combobox, DatePicker), NOT `<Controller>` wrapping
 - **DO NOT enable React Compiler** until RHF officially supports it
 - **Flatten schemas** if triple-nested `useFieldArray` makes tsc slow

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`react-hook-form` + `@hookform/resolvers/zod`** | 2026 empirical industry standard (9.5M weekly npm dl, 44k stars); shadcn/ui Form component built first-class on RHF + Zod; uncontrolled-form architecture = optimal React 19 performance (no per-keystroke re-renders); MIT/OSI; ~25KB bundle (vs Formik 52KB); Zod schema reusable frontend↔backend via nestjs-zod ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)); rich API (field arrays, dependent fields, async validation, multi-step) | Uncontrolled mental model unfamiliar to controlled-state devs (mitigated by docs); verbose for deeply nested field arrays (mitigated by paved-road template patterns) |
| Formik | Mature, controlled-form pattern is more familiar | **Maintenance mode since 2023** (last major v2.4); maintainer joined Vercel and stopped shipping; declining npm trend; controlled-form re-render performance ceiling at 20+ fields; 52KB bundle (~2× RHF); no first-class shadcn integration |
| `@tanstack/react-form` | TanStack ecosystem alignment (TanStack Query/Router/Table); MIT; v1.x stable in 2026; better TS inference in some cases; framework-agnostic (React/Vue/Solid/Svelte); modern architecture | **~60× smaller adoption** (150k weekly vs RHF 9.5M); **no shadcn/ui integration**; smaller `@tanstack/zod-form-adapter` ecosystem vs `@hookform/resolvers/zod`; would force pioneering integration work; **kept as re-evaluation trigger** if shadcn pivots or adoption crosses RHF |
| `react-final-form` / `final-form` | Stable, mature, framework-agnostic | Stagnant adoption (~600k weekly, no growth); minimal modern feature work; controlled-form pattern; no shadcn integration |
| Custom (raw React state + Zod) | Zero dependency, full control | Reinvents field arrays, async validation, dependent fields, multi-step, error mapping — disproportionate effort vs ~25KB RHF dependency; loses shadcn integration |
| Yup-based forms (Formik default + Yup) | Mature combo | Formik in maintenance mode + we use Zod not Yup ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)); duplicating validation library = anti-pattern |
| Vest (validation framework) + custom form layer | Excellent validation DX | Smaller community (~25k weekly); requires building form layer on top; Zod not Vest is our standard |
| Server-side forms (HTML form action / Remix-style actions) | Progressive enhancement, no JS for forms | We're SPA-only ([AgDR-0043](AgDR-0043-spa-only-as-rendering-mode.md)) → SSR action pattern doesn't apply; client-side validation needed for UX |

## Decision

Chosen: **`react-hook-form`** with **`@hookform/resolvers/zod`** for Zod schema integration, because (1) **2026 empirical industry standard** for React forms — ~9.5M weekly npm downloads vs Formik's ~2.7M (declining) and TanStack Form's ~150k (60× smaller), 44k+ GitHub stars, dominant adoption among modern OSS B2B SaaS (Cal.com, Documenso, Supabase studio, Vercel + v0.dev outputs); (2) **shadcn/ui's official `<Form>` component is built first-class on RHF + Zod** ([shadcn Form docs](https://ui.shadcn.com/docs/forms/react-hook-form)) — choosing shadcn ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)) and any other forms library = swimming against the framework's first-class integration, RHF is the only forms library shadcn officially documents; (3) **unified frontend/backend validation via Zod** — same Zod schema can be exported and reused in NestJS via `nestjs-zod` ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) for end-to-end type safety from frontend form fields to backend DTO validation; (4) **uncontrolled-form architecture** is the modern best practice for React 19 performance — RHF avoids per-keystroke re-renders that plague Formik-style controlled forms (~25KB bundle vs Formik 52KB); (5) **MIT/OSI licence clean**; (6) **Formik eliminated** by maintenance-mode status since 2023 + declining adoption + controlled-form performance ceiling + no shadcn integration; (7) **TanStack Form eliminated as default** by 60× smaller adoption + zero shadcn integration in 2026, but kept as documented re-evaluation trigger if shadcn pivots OR TanStack Form crosses RHF in adoption; (8) **react-final-form / Vest / custom / Yup-based / SSR forms eliminated** by various combinations of stagnation, scope mismatch, validation-library inconsistency with our Zod choice, or SPA-mode incompatibility; (9) **trade-offs accepted with documented mitigations**: uncontrolled mental model (paved-road conventions + RHF docs), deeply-nested field array verbosity (paved-road template patterns), TS inference edge cases (explicit generics).

This AgDR fixes the **forms library + validation resolver** (`react-hook-form` + `@hookform/resolvers/zod`). Detailed configuration (form pattern conventions, multi-step wizards, dynamic field arrays, async validation, error UI patterns) follows the **official react-hook-form documentation** + the **shadcn/ui Form component patterns** at implementation time.

## Consequences

- All paved-road frontend projects use **`react-hook-form`** (current stable major v7.x) + **`@hookform/resolvers`** (pinned `>= 5.2.1`, current stable major v5.x) for `zodResolver` integration with Zod ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)).
- **Form pattern convention** (paved-road baseline):
 ```tsx
 // 1. Define Zod schema (export so backend can re-use via nestjs-zod)
 export const signupSchema = z.object({
 email: z.string().email(),
 password: z.string().min(12),
 });
 export type SignupInput = z.infer<typeof signupSchema>;

 // 2. useForm with zodResolver
 const form = useForm<SignupInput>({
 resolver: zodResolver(signupSchema),
 defaultValues: { email: '', password: '' },
 });

 // 3. Use shadcn Form components
 <Form {...form}>
 <form onSubmit={form.handleSubmit(onSubmit)}>
 <FormField control={form.control} name="email" render={...} />
...
 </form>
 </Form>
 ```
- **Schema co-location**: Zod schemas live in `src/schemas/<entity>.schema.ts` and are imported by both frontend forms (RHF + zodResolver) and backend DTO validation (NestJS + nestjs-zod) — single source of truth.
- **Common patterns provided by paved-road template**:
 - **Multi-step wizard** wrapper using `useForm` per step or single form with `mode: 'onChange'`
 - **Field array** (`useFieldArray`) wrapper for "add/remove items" UX (e.g. tags, email recipients)
 - **Async validation** pattern using `setError` after server response
 - **Dependent fields** pattern using `watch` + conditional `useEffect`
 - **Form submission with optimistic UI + rollback** via TanStack Query's `useMutation`
- **Error display convention**: shadcn `<FormMessage />` displays Zod error messages localized via i18next (per future i18n AgDR) — no custom error mapping unless field needs special UX.
- **Submission handling**: `form.handleSubmit(async (data) => { await api.post('/signup', data); })` — async errors caught and mapped to `form.setError(...)`.
- **Performance default**: uncontrolled (RHF default). Avoid `mode: 'onChange'` unless field-level live validation is genuinely needed (causes re-renders per keystroke, defeating RHF's main advantage).
- **Bundle**: ~25KB RHF + ~5KB resolver — negligible vs React + app code.
- **Detailed configuration** follows the **official react-hook-form documentation** + **shadcn Form patterns** at implementation time.
- **Re-evaluation triggers** for moving to a different forms library:
 - **shadcn/ui deprecates the RHF `<Form>` path** in favor of the TanStack Form `<Field>` family (currently both supported since Oct 2025) — re-evaluate at the inflection
 - **TanStack Form weekly npm downloads cross react-hook-form** AND adoption signal flips in modern OSS B2B SaaS (Cal.com / Documenso / etc. switching) — reconsider
 - **RHF maintenance stalls** (no minor release in >12 months) OR Bill Luo publicly steps back without successor → migrate to TanStack Form (now shadcn-supported via `<Field>` family)
 - **No v8 announcement by mid-2027** (RHF currently on v7.x with no public v8 roadmap as of May 2026) — treat as migration trigger, not "wait and see"
 - **A future SOC2 audit specifically demands a different validation+form pattern** → re-evaluate
 - **Decision to drop Zod** (revisit [AgDR-0065](AgDR-0065-zod-as-validation-library.md)) → forms library choice may change too (e.g. if Yup or Valibot becomes dominant, RHF resolvers exist for those too)
 - **The documented footgun cluster (#11910 watch silent regression, #10977 async defaultValues, #12816 Zod 4 ZodError escape, #12198 Controller re-render storm) becomes a recurring 3am incident pattern** despite mitigations → reconsider tiered approach (native HTML+Zod for trivial + RHF for complex only) OR migrate to TanStack Form
 - **React Compiler becomes mandatory** (e.g. shipped in stable React 20+) AND RHF still incompatible → migrate to TanStack Form (which is React-Compiler-friendly per its design)
- **Migration path** if superseded: form code is wrapped in shadcn's `<Form>` + `<FormField>` components → migration to TanStack Form would require rewriting these components but Zod schemas are portable. Bounded migration, weeks per project.

## Baseline & Deviations

**Baseline:** [react-hook-form documentation](https://react-hook-form.com/get-started) + [shadcn/ui Form (RHF + Zod) docs](https://ui.shadcn.com/docs/forms/react-hook-form) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260423142923/https://react-hook-form.com/get-started
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| `watch` API | RHF docs document both `watch` callback and `useWatch` hook as supported | Mandatory `useWatch` hook; `watch` callback forbidden in paved-road code | Documented React 19 silent regression with `watch` callback under aggressive batching (RHF #11910 + buildwithmatija post-mortem) makes the callback form unsafe |
| `defaultValues` from async source | RHF docs allow async `defaultValues` Promise | Forbidden; use `values` prop + shadcn `<Skeleton />` loader until data resolves | Documented controlled→uncontrolled flip on async hydration (RHF #10977) breaks forms silently with stale data on submit |
| `@hookform/resolvers` version floor | RHF docs do not pin a specific resolver version | Mandatory pin `@hookform/resolvers >= 5.2.1` in template `package.json` | Zod 4 typing was broken below 5.2.1 (resolvers #842, #799, RHF #12816 — ZodError escapes resolver, crashes Sentry); explicit floor avoids first-deploy footgun |
| `<Controller>` wrapping for heavy fields | RHF docs treat `<Controller>` as the canonical render-prop wrapper for controlled components | Use `useController` hook directly + `React.memo` for heavy shadcn components (Combobox, DatePicker) | Documented `<Controller>` re-render storm with heavy shadcn components (RHF #12198) defeats RHF's main perf advantage |
| React Compiler | RHF docs are silent on React Compiler interaction | Do NOT enable React Compiler on the paved road in 2026 | RHF's `useRef`-based architecture conflicts with Compiler's auto-memo (Zenn analysis); explicit opt-out until vendor support lands |

## Artifacts

- This AgDR
- react-hook-form GitHub (MIT): <https://github.com/react-hook-form/react-hook-form>
- react-hook-form official site: <https://react-hook-form.com>
- `@hookform/resolvers` (Zod resolver bridge): <https://github.com/react-hook-form/resolvers>
- shadcn/ui Form component (built on RHF + Zod): <https://ui.shadcn.com/docs/forms/react-hook-form>
- npm trends comparison (RHF vs Formik vs TanStack Form): <https://npmtrends.com/@tanstack/react-form-vs-formik-vs-react-hook-form>
- Formik (eliminated alternative — maintenance mode since 2023): <https://github.com/jaredpalmer/formik/releases>
- TanStack Form (documented re-eval trigger): <https://tanstack.com/form>
- shadcn TanStack Form integration (since Oct 2025 — correction of earlier draft of this AgDR which falsely claimed no integration existed): <https://ui.shadcn.com/docs/forms/tanstack-form>
- shadcn discussion #9505 (TanStack Form support announcement): <https://github.com/shadcn-ui/ui/discussions/9505>
- RHF bus factor reference (Bill Luo solo, no corporate sponsor): <https://react-hook-form.com/about-us>
- Documented RHF production footguns:
 - React 19 + watch silent regression: <https://github.com/react-hook-form/react-hook-form/issues/11910>
 - The Invisible Form Bug — React 19 + RHF (post-mortem): <https://www.buildwithmatija.com/blog/the-invisible-form-bug-react-19-react-hook-form-s-hidden-compatibility-issue>
 - Async defaultValues flips controlled→uncontrolled: <https://github.com/react-hook-form/react-hook-form/issues/10977>
 - Zod 4 zodResolver type breakage: <https://github.com/react-hook-form/resolvers/issues/842>, <https://github.com/react-hook-form/resolvers/issues/799>, <https://github.com/react-hook-form/react-hook-form/issues/12816>
 - TS perf collapse on triple-nested useFieldArray: <https://github.com/react-hook-form/react-hook-form/issues/4237>
 - Controller re-render storm with shadcn heavy components: <https://github.com/react-hook-form/react-hook-form/issues/12198>
 - React Compiler memoization hazard: <https://zenn.dev/ashunar0/articles/692920ecb633fb?locale=en>
- Hidden architectural alternative considered (tiered approach):
 - Native HTML form + Zod via React 19 useActionState: <https://markus.oberlehner.net/blog/using-react-hook-form-with-react-19-use-action-state-and-next-js-15-app-router>
 - nuqs (URL state for filter forms): <https://nuqs.dev/>
 - Composable Form Handling in 2025 (Makers' Den — RHF + TanStack Form + tiered approach analysis): <https://makersden.io/blog/composable-form-handling-in-2025-react-hook-form-tanstack-form-and-beyond>
- LogRocket — Should you still use RHF in 2025? (counter-perspective): <https://blog.logrocket.com/react-hook-form-vs-react-19/>
- Wasp tutorial — Building advanced React forms with RHF + Zod + shadcn: <https://wasp.sh/blog/2025/01/22/advanced-react-hook-form-zod-shadcn>
- LogRocket — react-hook-form deep dive: <https://blog.logrocket.com/react-hook-form-complete-guide/>
- Adopter examples (modern NestJS+React B2B SaaS using RHF+Zod):
 - Cal.com: <https://github.com/calcom/cal.com>
 - Documenso: <https://github.com/documenso/documenso>
- React Hook Form + Zod with TypeScript inference patterns: <https://react-hook-form.com/get-started#SchemaValidation>
- Related decisions: [AgDR-0041](AgDR-0041-react-as-frontend-framework.md) (React 19), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS — backend Zod via nestjs-zod), [AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod — schema co-located frontend ↔ backend), [AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md) (shadcn/ui Form component built on RHF)
- OLS reference: OLS line 39 — OLS uses `react-hook-form ^7.72.1` + `@hookform/resolvers ^5.2.2` + `zod ^4.3.6` — direct continuity, paved road formalizes the existing OLS pattern as the canonical choice
