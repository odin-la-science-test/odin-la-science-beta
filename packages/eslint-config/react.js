import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';

import baseConfig from './base.js';

// ── AgDR-0227 — design-system primitives own their appearance ──────────────────
// Appearance (fill / border / colour) lives in the primitive's cva variants / tokens;
// `className` on a primitive is layout-only (width, margin, grid/flex). Enforced by
// resolving each JSX element's tag to its import *origin*: if the tag resolves to an
// import from the design-system barrel (default `@/components/ui`, the AgDR-0047 shadcn
// barrel), appearance utilities in a string `className` are an error.
//
// Import-origin — not a component name list — is the point: EVERY primitive exported
// from the barrel is covered automatically, so nothing is forgotten when the catalogue
// grows (the prior name-list selector only caught Input/Textarea/SelectTrigger). A small
// `allow` option exempts non-appearance barrel exports (decorative/background/icon
// components that legitimately take appearance classes). This is the ESLint-canonical
// "project-specific rule" case (inline flat-config plugin, no published package);
// precedent: Atlassian `@atlaskit/eslint-plugin-ui-styling-standard` no-classname-prop,
// jsx-eslint `forbid-component-props`. Options: `{ barrel?: string, allow?: string[] }`.
const DEFAULT_DS_BARREL = '@/components/ui';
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

const designSystemPlugin = {
  rules: {
    'no-primitive-appearance-override': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'AgDR-0227: design-system primitives own their appearance; className is layout-only.',
        },
        schema: [
          {
            type: 'object',
            properties: {
              barrel: { type: 'string' },
              allow: { type: 'array', items: { type: 'string' } },
            },
            additionalProperties: false,
          },
        ],
        messages: {
          override:
            'AgDR-0227: <{{name}}> is a design-system primitive — it owns its appearance. Use a cva variant/token; do not override fill/border/colour via className (className is layout-only: width, margin, grid/flex).',
        },
      },
      create(context) {
        const options = context.options[0] ?? {};
        const barrel = options.barrel ?? DEFAULT_DS_BARREL;
        const allow = new Set(options.allow ?? []);
        const sourceCode = context.sourceCode ?? context.getSourceCode();
        return {
          JSXOpeningElement(node) {
            if (node.name.type !== 'JSXIdentifier') return;
            const name = node.name.name;
            if (!/^[A-Z]/.test(name) || allow.has(name)) return;
            if (dsImportSource(sourceCode.getScope(node), name) !== barrel) return;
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
  },
};

export default [
  ...baseConfig,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    plugins: {
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
      'design-system': designSystemPlugin,
    },
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      ...jsxA11y.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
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
      // Per AgDR-0036 — design-tokens are the only sanctioned source of color.
      // Raw hex / rgb() literals outside the tokens module are forbidden.
      // Per AgDR-0037 — backdrop-blur is restricted to overlay primitives.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message:
            'Raw hex color literal — use the design-tokens module per AgDR-0036 (M3 via Carbon/Primer/Fluent/Polaris consensus).',
        },
        {
          selector: 'CallExpression[callee.name=/^rgba?$/]',
          message: 'Raw rgb()/rgba() call — use the design-tokens module per AgDR-0036.',
        },
        {
          selector: 'Literal[value=/backdrop-blur-(sm|md|lg|xl)/]',
          message:
            'backdrop-blur is restricted to overlay primitives per AgDR-0037 (glass conventions — overlays only, not layout). Override locally in the overlay component file if intentional.',
        },
      ],
      // Per AgDR-0227 — design-system primitives own their appearance. Import-origin rule
      // (defined above): forbids appearance utilities in a string `className` on any tag
      // imported from the `@/components/ui` barrel. Covers every primitive in the catalogue
      // automatically (no name list to forget). A consumer with non-appearance barrel exports
      // (decorative/background/icon components) passes them via the `allow` option, e.g.
      // ['error', { allow: ['DotBackground', 'Sparkles', 'ModuleIcon'] }].
      'design-system/no-primitive-appearance-override': 'error',
    },
  },
];
