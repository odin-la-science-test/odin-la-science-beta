import baseConfig from '@ols/eslint-config/base';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import eslintComments from 'eslint-plugin-eslint-comments';
import i18next from 'eslint-plugin-i18next';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// ── AgDR-0227 enforcement: design-system primitives own their appearance ──
// A small project-local ESLint rule (flat-config inline local plugin — no package, the
// ESLint-documented canonical case for a project-specific rule). It resolves each JSX
// element's IMPORT ORIGIN instead of a hand-maintained name list: any component imported
// from the design-system barrel '@/components/ui' is covered automatically — present AND
// future — minus a small set of non-appearance exports (icons / backgrounds / effects /
// Toaster). Forbids fill/border/colour utilities in a string `className`; appearance must
// come from cva variants/tokens. `className` for LAYOUT (width/margin/grid/flex) stays free.
// Precedent: Atlassian @atlaskit/eslint-plugin-ui-styling-standard `no-classname-prop`,
// jsx-eslint `forbid-component-props`. The stricter typed wall (drop the className appearance
// path, shadcn #2288 / Adobe Spectrum) is a deferred ideal in AgDR-0227 (a string cannot be
// typed "layout-only" without a large breaking refactor).
const DS_BARREL = '@/components/ui';
const DS_NON_APPEARANCE = new Set([
  'DotBackground',
  'GridBackground',
  'PatternBackground',
  'Sparkles',
  'SparklesCore',
  'FlipWords',
  'FlipWordsInline',
  'FlipIcons',
  'ModuleIcon',
  'DynamicIcon',
  'Toaster',
]);
const DS_APPEARANCE_UTIL =
  /(^|\s)(bg-|border-(?:border|input|primary|secondary|accent|destructive|success|warning|info|muted|popover|card|chrome|field|surface|ring))/;

function dsImportSource(scope, name) {
  for (let s = scope; s; s = s.upper) {
    const variable = s.variables.find((v) => v.name === name);
    if (!variable) continue;
    for (const def of variable.defs) {
      if (def.type === 'ImportBinding' && def.parent?.type === 'ImportDeclaration') {
        return def.parent.source.value;
      }
    }
    return null;
  }
  return null;
}

const olsDesignSystemPlugin = {
  rules: {
    'no-primitive-appearance-override': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'AgDR-0227: design-system primitives own their appearance; className is layout-only.',
        },
        schema: [],
        messages: {
          override:
            'AgDR-0227: <{{name}}> is a design-system primitive — it owns its appearance. Use a cva variant/token; do not override fill/border/colour via className (className is layout-only: width, margin, grid/flex).',
        },
      },
      create(context) {
        const sourceCode = context.sourceCode ?? context.getSourceCode();
        return {
          JSXOpeningElement(node) {
            if (node.name.type !== 'JSXIdentifier') return;
            const name = node.name.name;
            if (!/^[A-Z]/.test(name) || DS_NON_APPEARANCE.has(name)) return;
            if (dsImportSource(sourceCode.getScope(node), name) !== DS_BARREL) return;
            for (const attr of node.attributes) {
              if (
                attr.type === 'JSXAttribute' &&
                attr.name.type === 'JSXIdentifier' &&
                attr.name.name === 'className' &&
                attr.value &&
                attr.value.type === 'Literal' &&
                typeof attr.value.value === 'string' &&
                DS_APPEARANCE_UTIL.test(attr.value.value)
              ) {
                context.report({ node: attr, messageId: 'override', data: { name } });
              }
            }
          },
        };
      },
    },
    // AgDR-LOCAL-0017 closed glass catalogue (trip-wire b), riding on AgDR-0037:
    // glass surfaces MUST go through a named tier utility (`glass-overlay`,
    // `glass-card`, `glass-popover`, `glass-popover-dense`, `glass-frosted`, defined
    // in index.css) — inline `backdrop-blur-*` is the "glass-mess" pattern the closed
    // catalogue exists to forbid (every component inventing its own blur intensity).
    // So this rule flags the RAW `backdrop-blur` Tailwind utility only; the named
    // `glass-*` classes are the sanctioned catalogue and are never flagged. Marketing
    // (pages/landing) is relaxed (Vivid intensity; AgDR-0037 §6). A project-local rule
    // (not the dead react.js `no-restricted-syntax` selector) so it composes instead
    // of colliding with the AgDR-0036 raw-hex backlog that keeps that key 'off' here.
    'restrict-backdrop-blur': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'AgDR-LOCAL-0017 / AgDR-0037: glass goes through a named tier utility; inline backdrop-blur is forbidden.',
        },
        schema: [],
        messages: {
          restricted:
            'AgDR-LOCAL-0017: inline `{{cls}}` is forbidden — glass surfaces must use a named closed-catalogue tier (`glass-overlay` for modals, `glass-card` for cards, `glass-popover` for popovers/tooltips, …; defined in index.css). On Tier-1 layout / Tier-2 cards that should not be glass at all (AgDR-0037), drop the blur and use a solid bg-* token. Marketing (pages/landing) is exempt.',
          deprecatedFrosted:
            'AgDR-0037: `glass-frosted` is DEPRECATED — it put a backdrop-blur on controls (outline buttons, checkboxes), which Tier-1/2 forbids, and smears the canvas grid behind the control. Use a solid token (`bg-muted` for a control) or, for a real overlay/popover, `glass-overlay` / `glass-popover`.',
        },
      },
      create(context) {
        const filename = (context.filename ?? context.getFilename()).replace(/\\/g, '/');
        // Marketing surfaces run Vivid intensity and may use inline glass (AgDR-0037 §6).
        if (/\/pages\/landing\//.test(filename)) return {};
        // Matches the raw Tailwind utility (`backdrop-blur`, `backdrop-blur-sm`, …),
        // never the named `glass-*` catalogue classes (which contain no "backdrop-blur").
        const PATTERN = /backdrop-blur(?:-(?:none|sm|md|lg|xl|2xl|3xl|\[[^\]]+\]))?/;
        // The deprecated frosted-CONTROL tier — blur on a Tier-1/2 control (AgDR-0037).
        const FROSTED = /\bglass-frosted\b/;
        const check = (node, value) => {
          if (typeof value !== 'string') return;
          const m = PATTERN.exec(value);
          if (m) context.report({ node, messageId: 'restricted', data: { cls: m[0] } });
          if (FROSTED.test(value)) context.report({ node, messageId: 'deprecatedFrosted' });
        };
        return {
          Literal(node) {
            check(node, node.value);
          },
          TemplateElement(node) {
            check(node, node.value.cooked ?? node.value.raw);
          },
        };
      },
    },
  },
};

// OLS root ESLint flat config.
//
// Single config file at the root per ESLint v9 flat config docs convention. Lint-staged invokes
// eslint from root cwd → walks up to find this file. Workspace scripts (cwd=apps/web) also walk up
// and use this file (no per-workspace eslint.config.js).
//
// Layout:
//   - Paved-road @ols/eslint-config/base (AgDR-0023/0025/0027 + sonarjs + boundaries + tseslint
//     typeChecked + simple-import-sort) applies repo-wide.
//   - apps/web/** gets manually-composed React preset (AgDR-0062 marketing graphics restricted-imports
//     + AgDR-0036/0037 raw hex/backdrop-blur restricted-syntax) + OLS-specific disciplines
//     (i18next/no-literal-string, eslint-comments 3-rule discipline, no-console error, max-lines
//     400 warn, custom 5-group import sort, react-hooks v7 preset overrides, file-pattern exceptions).
//
// We deliberately do NOT extend @ols/eslint-config/react: OLS composes its own apps/web React
// preset (the v7 hooks API + the OLS-specific disciplines listed above) rather than inherit the
// shared paved-road preset. (The original rationale — an array-vs-object ESLint-normalize break from
// `reactHooks.configs['recommended-latest']` on react-hooks v6.1.1 — no longer applies: react.js now
// spreads the single-object `reactHooks.configs.flat.recommended` and package.json pins react-hooks
// ^7.0.0. Whether the divergence can now be collapsed onto the shared preset is unverified.)
// Tracked as paved-road finding in ALIGNMENT.local.md.
//
// Multi-PR ESLint migration (cf. ALIGNMENT.local.md §eslint). Paved-road type-checked + stylistic
// rules with substantial OLS apps/web backlog were turned OFF in PR1 (repo green), re-enabled
// progressively. Measured backlog (2026-05-20, apps/web, generated/** excluded):
//   - PR1: unify config at root + extend @ols/eslint-config/base + compose React preset (DONE).
//   - PR2-mechanical: 7 pure-syntax auto-fixable rules (DONE — see the per-rule notes below).
//   - PR3-type-syntax: consistent-type-imports (23) + no-unnecessary-type-assertion (43) +
//     non-nullable-type-assertion-style (3) — type-only, mostly auto-fixable (DONE).
//   - PR4-no-explicit-any: re-enable no-explicit-any (14 sites) — 6 typed (unknown/never), 6 lines
//     kept `any` with documented inline-disables (decoupled provider/factory callback shapes) (DONE).
//   - PR5-no-unsafe: re-enable no-unsafe-* family — type any-origin values at their boundary (DONE).
//   - PR6-trivial: require-await + sonarjs/{public-static-readonly, no-nested-template-literals,
//     concise-regex} (DONE).
//   - PR7-safe-stringification: no-base-to-string (12) + restrict-template-expressions (5) — routed
//     through a shared toDisplay(unknown) helper (apps/web/src/lib/to-display.ts) (DONE).
//   - PR8-no-empty-function (DONE), PR9-async (no-misused/no-floating-promises 343, DONE),
//     PR10-`as` (consistent-type-assertions 603, DONE), PR11..PR15 sonarjs (read-only-props 294 /
//     different-types / pseudo-random / nested-conditional / deprecation, DONE), PR16-prefer-
//     nullish-coalescing (135, DONE). All mechanically-adoptable paved-road rules are now enforced.
//   - #186 Sandi-Metz numeric family (AgDR-0025: max-lines-per-function/max-lines/max-params/
//     max-depth/max-nested-callbacks/complexity) — wired into base.js (warn) + escalated to error
//     for production here; 740 legacy violations adopted via per-package eslint-suppressions.json
//     ratchet (new violations fail; burn down with `eslint --prune-suppressions`); non-prod exempt
//     in the test/seed/e2e/config blocks below (DONE).
//   - Still OFF by design (not pending backlog): no-restricted-syntax (raw hex -> design-tokens
//     module, AgDR-0036/0037 — a design-system chantier needing the tokens module + per-colour
//     mapping + visual validation); jsx-a11y/no-autofocus (deliberate dialog/auth focus UX); and a
//     few sonarjs "align-paved relax candidates" that fit React/functional poorly (see rules below).

export default [
  ...baseConfig,
  {
    ignores: [
      '**/dist/**',
      // pnpm's content-addressable store lands in-repo on CI runners
      // (no global store on ephemeral pods) — never lint its vendored .d.ts.
      '**/.pnpm-store/**',
      '**/build/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      // Storybook build output (AgDR-0116) — a local artifact of `pnpm --filter @ols/web build-storybook`;
      // untracked, never hand-edited, and absent on CI. Already excluded by .jscpd.json,
      // .markdownlint-cli2.jsonc and cspell.json; linting it breaks `pnpm lint` locally with parse errors.
      '**/storybook-static/**',
      // orval client output (AgDR-0080) — regenerated by `pnpm --filter @ols/web orval`, never
      // hand-edited (plus the thin enums.ts/enum-values.ts alias layer over it). Linting it
      // produces churn that regeneration reverts. (Was previously only max-lines-exempt.)
      'apps/web/src/api/generated/**',
      // Prisma client output (apps/api) — generated, never hand-edited.
      'apps/api/src/generated/**',
      // Vendored paved-road scripts (agdr-conformance.ts hook; gen-verification-catalogue.ts) —
      // mirrored verbatim from the sensa-paved-road template, validated upstream at the producer;
      // linting the mirror here produces churn that the next `spr sync` reverts (same rationale as
      // the docs/agdr mirror).
      'scripts/git-hooks/**',
      'scripts/fitness/gen-*.ts',
      // opencode agent tooling — DEFERRED migration (cf. ALIGNMENT.local.md bucket 1); not part of
      // any tsconfig project, so type-checked linting only produces parse errors until adopted.
      '.opencode/**',
      // Generated CC agent hooks (AgDR-0168 force-continue/auto-approve + AgDR-0170 ntfy): emitted by
      // `spr mirror-agents` into .claude/hooks/*.{sh,mjs}; not in any tsconfig project, so type-aware
      // linting only yields parse errors. Never hand-edited — regenerated by `spr sync`. Same rationale
      // as .opencode/** above.
      '.claude/hooks/**',
      // Static public assets (e.g. apps/web/public/theme-init.js, AgDR-0038 no-FOUT script) —
      // plain browser scripts served as-is, not part of any tsconfig → typed linting only
      // produces parse errors.
      '**/public/**',
    ],
  },

  // ──── apps/web — React preset (manually composed from paved-road react.js, v7 hooks API) ────
  {
    files: ['apps/web/**/*.{ts,tsx,js,jsx}'],
    plugins: {
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
    },
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      ...jsxA11y.configs.strict.rules,
      // Per AgDR-0062 — marketing graphics libraries (tsparticles, three, custom shaders)
      // are confined to apps/marketing/**. Importing them elsewhere ships heavy WebGL
      // payloads into product surfaces that don't need them.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@tsparticles/*',
                'tsparticles',
                'three',
                'three/*',
                '*.glsl',
                '*.frag',
                '*.vert',
              ],
              message:
                'Marketing graphics libs (tsparticles / three / shaders) are restricted to apps/marketing/** per AgDR-0062. Override locally in apps/marketing/eslint.config.ts if needed.',
            },
          ],
        },
      ],
    },
  },
  // apps/web — React Hooks v7 preset (flat API)
  {
    files: ['apps/web/**/*.{ts,tsx,js,jsx}'],
    ...reactHooks.configs.flat.recommended,
  },

  // ──── apps/web — OLS-specific overrides + layered rules ────
  {
    files: ['apps/web/**/*.{ts,tsx,js,jsx}'],
    plugins: {
      i18next,
      'eslint-comments': eslintComments,
    },
    rules: {
      // ─────────────────────────────────────────────────────────────────────────────
      // PR1 — Disable paved-road rules with substantial backlog until later PRs clear them
      // ─────────────────────────────────────────────────────────────────────────────
      // PR10 (consistent-type-assertions / `as` ban) re-enabled by removing the `off` override
      // → inherits base.js ['error', { assertionStyle: 'never' }]. 603 → 0: ~580 casts removed
      // via row-field reads / toDisplay / instanceof narrowing / typed-source (generic threading,
      // e.g. useInlineAutoSave Path<TForm>, useModuleShell<S>) / type guards; 23 documented
      // inline-disables remain at genuine type-system boundaries (reflection / dynamic dispatch,
      // optimistic-UI placeholders, untrusted/persisted JSON, 3rd-party typing gaps,
      // generic-erasure at store/contract boundaries). cf. ALIGNMENT.local.md §eslint PR10.
      // PR3 backlog: ~155 raw hex literals to migrate to design-tokens module
      'no-restricted-syntax': 'off',
      // PR4: no-explicit-any re-enabled (inherits base.js error; 14 sites typed by hand).
      // PR5: no-unsafe-* family re-enabled (removed off overrides → inherit base.js error;
      // any-origin values typed at their boundary, a few documented inline-disables).
      // PR9 (async promises) re-enabled by removing the `off` overrides → inherit base.js error.
      // 343 sites fixed: mutation onSuccess/onSettled invalidations `return`/`Promise.all` (TanStack
      // Query guidance), all other fire-and-forget promises (navigate, store actions, clipboard,
      // SSE, hydrate) marked `void`, async handlers passed to props wrapped `() => void handler()`.
      // cf. ALIGNMENT.local.md §eslint PR9.
      // PR2 (mechanical) — pure-syntax auto-fixable rules re-enabled (inherit paved-road severity,
      // eslint --fix applied, 0 residual, typecheck preserved). Re-enabled in this PR:
      // consistent-indexed-object-style, array-type, dot-notation, consistent-type-definitions,
      // prefer-optional-chain (this block) + no-duplicate-type-constituents, consistent-generic-constructors (misc block).
      // Still OFF (not auto-fixable OR auto-fix breaks typecheck — deferred to later PRs):
      // PR16 (prefer-nullish-coalescing) re-enabled by removing the `off` override → inherits base.js
      // (stylistic-type-checked) error. `||` → `??` where the left operand's falsy-but-defined values
      // (0, '', false, NaN) are NOT meaningful default triggers; sites where a falsy primitive must keep
      // falling through to the default kept `||` with a documented inline-disable. cf. §eslint PR16.
      // PR8 (no-empty-function) re-enabled by removing the `off` override → inherits base.js error.
      // 10 production no-ops rewritten to `() => undefined` (inline-friendly, behaviour-identical) or
      // documented catch-swallows; the ~21 test-file empties (mock callbacks, stub setters) are
      // exempted in the test block below, consistent with no-explicit-any / no-unsafe-* being off there.
      // PR6 (trivial mechanical) re-enabled by removing the `off` overrides → inherit base.js error:
      //   require-await, sonarjs/{public-static-readonly, no-nested-template-literals, concise-regex}.
      // PR7 (safe display stringification) — re-enabled by removing the `off` overrides → inherit
      // base.js severity. unknown-typed values reaching String()/template literals are routed through
      // a shared toDisplay(unknown) helper (apps/web/src/lib/to-display.ts) that avoids "[object Object]".
      // PR3 (type-syntax) — re-enabled by removing the `off` override → inherits base.js severity:
      //   consistent-type-imports (inline-type-imports, aligns with verbatimModuleSyntax),
      //   no-unnecessary-type-assertion, non-nullable-type-assertion-style.
      // eslint --fix applied; the few type-breaking auto-fixes documented in §eslint were handled
      // by hand (inline `eslint-disable-next-line` with description where the assertion is load-bearing).
      // PR11 (sonarjs/prefer-read-only-props) re-enabled by removing the `off` override →
      // inherits base.js error. 294 component props parameter types wrapped in `Readonly<…>`
      // (ts-compiler codemod: locate ParameterDeclaration at each violation, wrap its type node).
      // Behaviour-neutral (type-only); tsc --noEmit clean (no props-mutation breakage surfaced).
      // cf. ALIGNMENT.local.md §eslint PR11.
      // PR12 (sonarjs/different-types-comparison) re-enabled by removing the `off` override →
      // inherits base.js error. 9 dead comparisons fixed: 5 redundant null/undefined checks removed
      // (the compared value's type excludes that branch), 4 in profiles-utils kept as defensive
      // guards against partial persisted snapshots by making those ProfileSnapshot fields optional.
      // cf. ALIGNMENT.local.md §eslint PR12.
      // PR13 (sonarjs/pseudo-random + sonarjs/slow-regex) re-enabled by removing the `off`
      // overrides → inherit base.js error. pseudo-random: 4 id generators switched from Math.random
      // to a Web Crypto CSPRNG helper (lib/random-id.ts), preserving the `prefix-ts-rand` shape.
      // slow-regex: 1 site inline-disabled (negated class [^>] → linear backtracking, documented).
      // cf. ALIGNMENT.local.md §eslint PR13.
      // PR14 (sonarjs/no-nested-conditional) re-enabled by removing the `off` override → inherits
      // base.js error. 17 nested ternaries flattened: cn() chains → conditional args, standalone
      // assignments → inner ternary extracted to a named const, JSX-embedded → IIFE / let+if-else.
      // cf. ALIGNMENT.local.md §eslint PR14.
      // PR15 (sonarjs/deprecation) re-enabled by removing the `off` override → inherits base.js
      // error. 10 deprecated-API uses replaced: 6 zod v4 `z.string().email(msg)` → top-level
      // `z.email({ message })`; 3 React `MutableRefObject<T>` → `RefObject<T>` (merged in React 19);
      // 1 `MessageEditHistory isOwn` prop (already unused, @deprecated) removed. cf. §eslint PR15.
      // PR2-3 backlog: sonarjs recommended quality nudges (remaining)
      'sonarjs/void-use': 'off', // conflicts with PR9 `void promise` idiom (see backlog note) — align-paved relax candidate
      // sonarjs/use-type-alias + sonarjs/class-name re-enabled (off overrides removed →
      // inherit base.js): measured 0 violations in apps/web, so the discipline is locked in
      // at zero cost.
      // sonarjs/cognitive-complexity re-enabled (off override removed → inherits base.js
      // error, threshold 15). The 9 functions that were over (16–39, incl. the core
      // createCrudHooks at 39) were flattened by extracting helpers / early returns;
      // createCrudHooks + parseGroup got characterization tests first. cf. ALIGNMENT.local.md.
      // jsx-a11y/no-autofocus stays off — autofocus is a deliberate UX pattern in OLS
      // (focusing the first field of dialogs / auth forms on mount, 48 sites). Enabling it
      // would mean either degrading that focus UX or 48 inline-disables; documented as a
      // legitimate OLS divergence rather than churn.
      'jsx-a11y/no-autofocus': 'off',
      // noninteractive-tabindex / static-element-interactions / noninteractive-element-interactions
      // re-enabled (off overrides removed → inherit base.js error). The 4 pre-existing sites are
      // intentional patterns (image-viewer role="application" widget, mega-menu hover/focus wrapper,
      // mascot-3d keyboard-focusable decorative animation) carrying documented inline-disables;
      // the rules now catch genuine future a11y regressions (e.g. a div with onClick + no keyboard).
      // Kept off — poor fit for this functional/React codebase (align-paved relax
      // candidates, like function-return-type below):
      //  - sonarjs/no-nested-functions counts array-method callbacks (.map/.filter/.forEach)
      //    as nesting levels, so natural data pipelines exceed 4 levels without real
      //    complexity: TanStack Query setQueryData updaters (old.pages.map → content.filter),
      //    zustand store updaters, JSX render maps with inline handlers, three.js
      //    scene.traverse → material.forEach (8 sites). Extracting would thread captured
      //    state through params and hurt locality.
      //  - sonarjs/no-selector-parameter flags React components taking a boolean mode prop
      //    (isSelectionMode in data-card/data-table); splitting a component per render-mode
      //    flag is not idiomatic React (2 sites).
      'sonarjs/no-nested-functions': 'off',
      'sonarjs/no-selector-parameter': 'off',
      // Kept off deliberately (PR13 triage — poor fit, [align-paved] relax candidates):
      //  - function-return-type fights React idioms: render helpers legitimately return ReactNode
      //    (element | null | string) and data accessors return domain unions; the rule treats each
      //    branch's type as a violation. All 10 hits were such functions.
      //  - sonarjs/no-unused-vars duplicates @typescript-eslint/no-unused-vars (already on, warn) but
      //    ignores its `^_` exemption, so it only flags the idiomatic destructure-omit pattern
      //    (`const { confirmPassword: _, ...rest } = data`). Net false-positives.
      'sonarjs/function-return-type': 'off',
      'sonarjs/no-unused-vars': 'off',
      // Kept off deliberately: OLS uses documented semantic string aliases for extensibility
      // (`type ActivityBarItemId = string` "to allow module-contributed items", WidgetId,
      // BottomPanelTab = BuiltinTab | string). These are a widely-accepted domain-typing pattern;
      // removing them loses intent. Candidate [align-paved]: relax these in paved-road sonarjs config.
      'sonarjs/redundant-type-aliases': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
      'sonarjs/no-hardcoded-passwords': 'off',
      'sonarjs/no-hardcoded-ip': 'off',
      // `this: void` recommendation from sonarjs/typescript-eslint — opt-in style, off for now
      '@typescript-eslint/unbound-method': 'off',

      // ──── OLS i18n discipline (kept) ────
      'i18next/no-literal-string': [
        'warn',
        {
          mode: 'jsx-text-only',
          'jsx-attributes': {
            exclude: [
              'className',
              'style',
              'src',
              'alt',
              'href',
              'to',
              'target',
              'key',
              'id',
              'name',
              'type',
              'value',
              'data-testid',
              'data-tour',
            ],
          },
          'jsx-components': { exclude: ['kbd'] },
        },
      ],

      // ──── OLS eslint-disable discipline (kept) ────
      'eslint-comments/require-description': ['error', { ignore: ['eslint-enable'] }],
      'eslint-comments/no-unlimited-disable': 'error',
      'eslint-comments/no-unused-disable': 'warn',

      // ──── OLS clean code (kept) ────
      'no-console': 'error',
      // Sandi-Metz numeric family (#186): AgDR-0025 prescribes these (warn default in base.js);
      // OLS escalates to error for production code — AgDR-0025's sanctioned "escalate to error per
      // project-specific override" for chronic violations. Existing debt is captured in
      // eslint-suppressions.json (per-package ratchet, auto-read from cwd); new violations fail.
      // Burn down via refactor + `eslint --prune-suppressions`. Tests / non-prod exempt below.
      // CI lints per-package (cwd = apps/web | apps/api) so each ratchet file is found; pre-commit
      // lint-staged runs from the repo root and disables these 6 rules (it cannot see the
      // per-package suppression paths) — CI's per-package lint is the authoritative gate.
      // max-lines 300 here drops the prior apps/web-local warn-400 divergence (the #186 finding).
      'max-lines-per-function': [
        'error',
        { max: 50, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', { max: 4 }],
      'max-depth': ['error', { max: 4 }],
      'max-nested-callbacks': ['error', { max: 3 }],
      complexity: ['error', { max: 10 }],
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      '@typescript-eslint/no-require-imports': 'error',

      // Import ordering — override base.js default with OLS 5-group order
      'simple-import-sort/imports': [
        'warn',
        {
          groups: [
            ['^node:'],
            ['^react', '^@?\\w'],
            ['^@/'],
            ['^\\.\\./', '^\\./', '^\\.\\.'],
            ['^\\..*\\.css$'],
          ],
        },
      ],

      // React hooks v7 overrides
      'react-refresh/only-export-components': 'off',
      'react-hooks/exhaustive-deps': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/static-components': 'off',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/globals': 'warn',
      'react-hooks/incompatible-library': 'off',
      'react-hooks/immutability': 'off',
    },
  },

  // ──── apps/web — AgDR-0227: component customization discipline (import-origin) ────
  // Enforced by the project-local `ols-ds/no-primitive-appearance-override` rule defined at the
  // top of this file: it covers EVERY design-system primitive imported from '@/components/ui'
  // (present + future, NO hand-maintained name list) and forbids fill/border/colour utilities in
  // a string className — appearance comes from cva variants/tokens, className stays layout-only.
  // Replaces the former hand-listed no-restricted-syntax selector (Input|Textarea|SelectTrigger),
  // which silently missed Button/Card/… and every new primitive.
  {
    files: ['apps/web/**/*.{ts,tsx,js,jsx}'],
    plugins: { 'ols-ds': olsDesignSystemPlugin },
    rules: {
      'ols-ds/no-primitive-appearance-override': 'error',
      // AgDR-LOCAL-0017 closed-glass gate (re-enabled, #151): flags the raw inline
      // `backdrop-blur` Tailwind utility (mandating a named glass-* tier instead);
      // exempts marketing under pages/landing. Named glass-* classes are not flagged.
      'ols-ds/restrict-backdrop-blur': 'error',
    },
  },

  // ──── apps/web — File-pattern exceptions ────
  {
    files: [
      'apps/web/**/*.test.{ts,tsx}',
      'apps/web/**/*.config.{ts,js}',
      'apps/web/**/vite.config.ts',
      'apps/web/**/test/**',
    ],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      'i18next/no-literal-string': 'off',
      // vi.mock() must precede imports in Vitest — incompatible with import/first
      'import/first': 'off',
      // Tests use any-typed mocks, spies and JSON fixtures (vi.fn, `as any` mock access,
      // JSON.parse of fixtures). no-unsafe-* in tests is noise — consistent with no-explicit-any
      // being off here. The rules stay enforced on all production code.
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      // Empty mock callbacks / stub setters (vi.fn(() => {}), `set href(_) {}`, no-op event
      // handlers) are idiomatic in tests — same rationale as no-explicit-any / no-unsafe-* above.
      '@typescript-eslint/no-empty-function': 'off',
      // sonarjs/no-duplicate-string off in tests (#185, AgDR-0027): fixtures, mock payloads and
      // repeated assertion/expectation strings legitimately duplicate literals — the rule targets
      // production maintainability, not test data. Stays enforced (threshold 5) on production code.
      'sonarjs/no-duplicate-string': 'off',
      // Sandi-Metz numeric family (#186, AgDR-0025) off for non-production code: test setup
      // blocks (describe/beforeEach), fixtures, seed/e2e/scripts and config files legitimately
      // exceed size/param/nesting/complexity bounds — the family targets production code. Prod
      // enforces them at error via base.js + the eslint-suppressions.json ratchet.
      'max-lines-per-function': 'off',
      'max-lines': 'off',
      'max-params': 'off',
      'max-depth': 'off',
      'max-nested-callbacks': 'off',
      complexity: 'off',
    },
  },
  // Logger is the only file allowed to use console
  { files: ['apps/web/**/lib/logger.ts'], rules: { 'no-console': 'off' } },
  // AgDR-0224 / AgDR-LOCAL-0030 — "core never names a module": the shell/core must not
  // hardcode a module by string-literal id. System surfaces are reached by ROLE accessor
  // (registry.getNotificationProvider() / getNotificationFeed() / getNotificationRoutePath());
  // a deliberate product cross-link uses a justified inline eslint-disable.
  {
    files: ['apps/web/**/components/common/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.property.name=/^(getById|getRoutePath)$/] > Literal',
          message:
            "Core/shell must not name a module by string-literal id (AgDR-0224 / AgDR-LOCAL-0030 'core never names a module'). Reach system surfaces via a registry ROLE accessor — e.g. getNotificationProvider() / getNotificationFeed() / getNotificationRoutePath() — or add one for the capability.",
        },
      ],
    },
  },
  // Landing page = marketing, not translated
  {
    files: ['apps/web/**/pages/landing/**'],
    rules: { 'i18next/no-literal-string': 'off' },
  },
  // Root error boundary = minimal fallback without i18n
  {
    files: ['apps/web/**/root-error-boundary.tsx'],
    rules: { 'i18next/no-literal-string': 'off' },
  },
  // Scientific calculators — SI units and formulas not translated
  {
    files: ['apps/web/**/features/biotools/**', 'apps/web/**/features/buffer-calc/**'],
    rules: { 'i18next/no-literal-string': 'off' },
  },
  // shadcn primitive — sr-only label is standard
  {
    files: ['apps/web/**/components/ui/dialog.tsx'],
    rules: { 'i18next/no-literal-string': 'off' },
  },
  // theme-provider has a setState-in-effect anti-pattern (line 46). Real bug deferred to PR2:
  // refactor the `effective` state to derive via useMemo(effectiveFromMode(mode), [mode]) and
  // keep the document.documentElement.dataset.theme side effect in a separate useEffect.
  {
    files: ['apps/web/**/providers/theme-provider.tsx'],
    rules: { 'react-hooks/set-state-in-effect': 'off' },
  },
  // AgDR-0062 override: tsparticles/three are intentionally used on marketing surfaces in OLS v1
  // (no separate apps/marketing app yet). Future split will move these files out of apps/web.
  {
    files: [
      'apps/web/**/components/ui/sparkles.tsx',
      'apps/web/**/components/ui/sparkles-config.ts',
      'apps/web/**/pages/landing/components/mascot-3d.tsx',
    ],
    rules: { 'no-restricted-imports': 'off' },
  },
  // Generated files, presets, framework layouts exempt from max-lines
  {
    files: [
      // (apps/web/src/api/generated/** is globally ignored above — no per-rule exemption needed.)
      'apps/web/**/theme-presets.ts',
      'apps/web/**/modules/layout/collection-layout.tsx',
      // Complex chat components (real-time messaging, >400 lines justified)
      'apps/web/**/features/chat/components/**',
    ],
    rules: { 'max-lines': 'off' },
  },

  // ──── apps/api — NestJS backend (node preset = base.js + node globals + no-console warn) ────
  // apps/api is folded into this root config (no standalone apps/api/eslint.config.mjs, mirroring
  // how apps/web was unified). Multi-PR migration (cf. ALIGNMENT.local.md §eslint apps/api):
  //   - PR1 (this): adopt base.js, exempt test files (mocks are intentionally any-typed), auto-fix
  //     the mechanical backlog, disable the heavier rules below with a documented plan. Green.
  //   - Later PRs clear the backlog (consistent-type-assertions `as` ban, etc.).
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // Sandi-Metz numeric family (#186): escalated to error for production (AgDR-0025 project
      // override for chronic violations); existing debt in apps/api/eslint-suppressions.json. See
      // the apps/web block above for the full rationale. Tests / seed / scripts exempt below.
      'max-lines-per-function': [
        'error',
        { max: 50, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', { max: 4 }],
      'max-depth': ['error', { max: 4 }],
      'max-nested-callbacks': ['error', { max: 3 }],
      complexity: ['error', { max: 10 }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      // PR-as-api: consistent-type-assertions (`as` ban) re-enabled by removing the `off` override
      // → inherits base.js ['error', { assertionStyle: 'never' }]. cf. ALIGNMENT.local.md §eslint PR-as-api.
      // Doublon of @typescript-eslint/no-unused-vars without the `^_` exemption (apps/web PR13 call).
      'sonarjs/no-unused-vars': 'off',
      // align-paved relax candidate (conflicts with the `void promise` idiom — same as apps/web).
      'sonarjs/void-use': 'off',
    },
  },
  {
    // apps/api test files: mocks/spies/fixtures are intentionally any-typed; fake credentials,
    // debug logging, empty Pact state handlers and test-data regexes are test concerns, not prod.
    files: ['apps/api/**/*.spec.ts', 'apps/api/**/*.e2e-spec.ts', 'apps/api/test/**/*.ts'],
    languageOptions: {
      globals: { ...globals.jest },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'sonarjs/no-hardcoded-passwords': 'off',
      'no-console': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      'sonarjs/slow-regex': 'off',
      'sonarjs/no-try-promise': 'off',
      // sonarjs/no-duplicate-string off in tests (#185, AgDR-0027): fixtures, fake credentials,
      // repeated assertion/expectation strings legitimately duplicate literals — the rule targets
      // production maintainability, not test data. Stays enforced (threshold 5) on production code.
      'sonarjs/no-duplicate-string': 'off',
      // Sandi-Metz numeric family (#186, AgDR-0025) off for non-production code: test setup
      // blocks (describe/beforeEach), fixtures, seed/e2e/scripts and config files legitimately
      // exceed size/param/nesting/complexity bounds — the family targets production code. Prod
      // enforces them at error via base.js + the eslint-suppressions.json ratchet.
      'max-lines-per-function': 'off',
      'max-lines': 'off',
      'max-params': 'off',
      'max-depth': 'off',
      'max-nested-callbacks': 'off',
      complexity: 'off',
      // consistent-type-assertions is now ENFORCED in apps/api tests (no override): paved-road
      // base.js was corrected to AgDR-0025's `assertionStyle: 'as', objectLiteralTypeAssertions:
      // 'never'` (it had drifted to the over-strict `never`, which banned all `as`). Under the
      // `as` style, the idiomatic mock casts here — `argon2.verify as jest.Mock`, `x as unknown
      // as PrismaService`, `{...} as unknown as ArgumentsHost` — are all allowed; only direct
      // object-literal assertions (`{...} as Dto`) are banned. The handful of partial-fixture
      // sites are typed at source (double-assertion or a Partial<T> helper). This removes the
      // former apps/api-vs-apps/web test divergence — both now enforce the same rule.
    },
  },

  {
    // apps/api dev/ops scripts — DB seed + k6 load tests. Not application code: run by external
    // runtimes (ts-node / the k6 binary) with their own injected globals; console output and
    // procedural structure are expected. (Not linted at all under the prior standalone config.)
    files: ['apps/api/prisma/seed.ts', 'apps/api/test/performance/**'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      'no-console': 'off',
      'no-undef': 'off',
      'sonarjs/cognitive-complexity': 'off',
      'sonarjs/no-nested-conditional': 'off',
    },
  },

  // ──── Files outside any tsconfig project — disable parser projectService + type-checked rules ────
  // Type-checked rules require type info from the project, which these files don't have in their
  // tsconfig. Applies repo-wide (root configs, per-workspace configs, e2e tests, contract tests).
  {
    files: [
      '**/*.config.{js,ts,cjs,mjs}',
      'eslint.config.js',
      '.dependency-cruiser.cjs',
      'packages/eslint-config/*.js',
      'apps/api/prisma/seed.ts',
      'apps/api/test/performance/*.k6.js',
      'apps/api/scripts/**/*.ts',
      'load/smoke.js',
      'scripts/**/*.ts',
      'apps/web/playwright.config.ts',
      'apps/web/vite.config.ts',
      'apps/web/.storybook/**/*.{ts,tsx}',
      'apps/web/vitest.contract.config.ts',
      'apps/web/.lighthouserc.cjs',
      'apps/web/e2e/**/*.{ts,tsx}',
      'apps/web/test/contract/**/*.{ts,tsx}',
    ],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      // CJS config files (.lighthouserc.js) and Vite/Vitest/Playwright/i18next-cli
      // configs use Node globals (module, process, __dirname). Add them so `no-undef` passes.
      globals: { ...globals.node, ...globals.browser },
      parserOptions: {
        ...tseslint.configs.disableTypeChecked.languageOptions?.parserOptions,
        projectService: false,
        project: false,
      },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      // sonarjs scans string literals for password-like patterns. This config file references rule
      // names like `sonarjs/no-hardcoded-passwords` as string keys — false positives.
      'sonarjs/no-hardcoded-passwords': 'off',
      // sonarjs/no-duplicate-string off here too (#185, AgDR-0027): this set is non-production code —
      // config files, build/seed scripts, e2e + contract specs. Repeated literals are intrinsic
      // (seed fixtures like 'Admin User', e2e selectors/test text, config keys), not a production
      // maintainability smell. The rule stays enforced (threshold 5) on application code.
      'sonarjs/no-duplicate-string': 'off',
      // Sandi-Metz numeric family (#186, AgDR-0025) off for non-production code: test setup
      // blocks (describe/beforeEach), fixtures, seed/e2e/scripts and config files legitimately
      // exceed size/param/nesting/complexity bounds — the family targets production code. Prod
      // enforces them at error via base.js + the eslint-suppressions.json ratchet.
      'max-lines-per-function': 'off',
      'max-lines': 'off',
      'max-params': 'off',
      'max-depth': 'off',
      'max-nested-callbacks': 'off',
      complexity: 'off',
    },
  },

  // Prettier compat layer — must be last to disable ESLint rules conflicting with Prettier
  eslintConfigPrettier,
];
