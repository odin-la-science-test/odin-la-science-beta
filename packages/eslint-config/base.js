import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import importPlugin from 'eslint-plugin-import';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  sonarjs.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      import: importPlugin,
      'simple-import-sort': simpleImportSort,
      boundaries,
    },
    settings: {
      // Per AgDR-0023 — eslint-plugin-boundaries elements are wired by package name.
      // Consumer projects extend this with project-specific element types (controllers,
      // services, scenes, shared) in their root eslint.config.ts.
      'boundaries/elements': [
        { type: 'app', pattern: 'apps/*' },
        { type: 'package', pattern: 'packages/*' },
      ],
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-enum-comparison': 'error',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'import/first': 'error',
      'import/no-duplicates': 'error',
      'import/newline-after-import': 'error',
      // Per AgDR-0027 — a string literal repeated >=5 times in a file must become a single named
      // constant (maintainability: one edit site, intent-revealing name). Threshold 5 (not the
      // sonarjs default 3) tolerates incidental short repeats. Consumers exempt non-production code
      // (tests, fixtures, seed scripts, e2e/contract specs, config files) in their root config.
      'sonarjs/no-duplicate-string': ['error', { threshold: 5 }],
      // Per AgDR-0025 — Sandi-Metz numeric family + cyclomatic complexity (Fowler "Bloaters").
      // Severity is `warn` here (the paved-road default: surfaces in CI output without blocking,
      // judgment applied at PR review); a consumer with chronic violations escalates to `error`
      // per project-specific override and adopts the legacy debt via ESLint's eslint-suppressions
      // ratchet. Consumers exempt non-production code (tests, seed/e2e/scripts, configs) and may
      // set `max-lines-per-function: off` for test files (describe/beforeEach legitimately exceed).
      'max-lines-per-function': [
        'warn',
        { max: 50, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
      'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
      'max-params': ['warn', { max: 4 }],
      'max-depth': ['warn', { max: 4 }],
      'max-nested-callbacks': ['warn', { max: 3 }],
      complexity: ['warn', { max: 10 }],
      // Per AgDR-0023 — apps cannot import from each other.
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            { from: 'app', allow: ['package'] },
            { from: 'package', allow: ['package'] },
          ],
        },
      ],
    },
  },
  prettierConfig,
);
