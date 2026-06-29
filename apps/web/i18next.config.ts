import { defineConfig } from 'i18next-cli';

export default defineConfig({
  locales: ['en', 'fr'],
  extract: {
    input: ['src/**/*.{ts,tsx}'],
    // Runtime locales live at public/locales/<lng>/common.json (single `common`
    // namespace, loaded by src/i18n.ts — ns: ['common'], defaultNS: 'common').
    // The previous src/i18n/locales/{{language}}.json + defaultNS:'translation'
    // pointed extract/types/status at non-existent files (issue #165).
    output: 'public/locales/{{language}}/common.json',
    defaultNS: 'common',
    keySeparator: '.',
    nsSeparator: ':',
    contextSeparator: '_',
    functions: ['t', '*.t'],
    transComponents: ['Trans'],
  },
  types: {
    input: ['public/locales/{{language}}/{{namespace}}.json'],
    output: 'src/types/i18next.d.ts',
  },
});
