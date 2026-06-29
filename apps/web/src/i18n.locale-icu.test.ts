import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import i18next from 'i18next';
import ICU from 'i18next-icu';

// Guards against the ICU interpolation footgun fixed in #741 and its 4 siblings:
// the app's i18next runs the ICU backend (`src/i18n.ts`), where interpolation is
// SINGLE-brace `{name}`. A double-brace `{{name}}` token — the default-backend
// syntax — is parsed by ICU as an *escaped literal* and renders the braces
// verbatim (e.g. the `/login` logo `alt` announced "Logo {{name}}" to screen
// readers). This spec loads the COMMITTED locale JSON, interpolates every
// placeholder through a real ICU instance, and asserts no literal `{`/`}` survive.

const here = dirname(fileURLToPath(import.meta.url));
const localesDir = resolve(here, '..', 'public', 'locales');
const LOCALES = ['en', 'fr'] as const;

function loadLocale(lng: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(localesDir, lng, 'common.json'), 'utf8'));
}

interface Leaf {
  key: string; // dotted path
  value: string;
}

function flatten(obj: Record<string, unknown>, prefix = ''): Leaf[] {
  const out: Leaf[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out.push({ key, value: v });
    } else if (v && typeof v === 'object') {
      out.push(...flatten(v as Record<string, unknown>, key));
    }
  }
  return out;
}

// ICU argument tokens look like `{name}` / `{count, number}` / `{count, plural, ...}`:
// an opening brace, an identifier, then `}` or `,`. This deliberately does NOT match
// literal braces around non-identifier content (e.g. the JSON code-sample placeholder
// `{"id": 1, "name": "..."}`, where `{` is followed by `"`), so intentional literal
// braces are never treated as broken interpolation.
const ICU_ARG = /\{\s*(\w+)\s*[,}]/g;

function placeholderArgs(value: string): string[] {
  const args = new Set<string>();
  ICU_ARG.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ICU_ARG.exec(value)) !== null) {
    if (m[1]) args.add(m[1]);
  }
  return [...args];
}

describe('locale ICU interpolation', () => {
  // One ICU i18next instance per locale, mirroring the runtime config in
  // `src/i18n.ts` (`.use(ICU)`), so the assertions exercise the real parser.
  const instances = new Map<string, typeof i18next>();

  beforeAll(async () => {
    for (const lng of LOCALES) {
      const inst = i18next.createInstance();
      await inst.use(ICU).init({
        lng,
        resources: { [lng]: { common: loadLocale(lng) } },
        ns: ['common'],
        defaultNS: 'common',
        interpolation: { escapeValue: false },
      });
      instances.set(lng, inst);
    }
  });

  it.each(LOCALES)('%s/common.json has no double-brace `{{ }}` placeholders', (lng) => {
    const offenders = flatten(loadLocale(lng)).filter((leaf) => leaf.value.includes('{{'));
    expect(offenders.map((o) => `${o.key} = ${o.value}`)).toEqual([]);
  });

  it.each(LOCALES)(
    '%s/common.json: every ICU argument placeholder resolves (no token survives)',
    (lng) => {
      const inst = instances.get(lng);
      if (!inst) throw new Error(`missing i18next instance for ${lng}`);

      const offenders: string[] = [];
      for (const { key, value } of flatten(loadLocale(lng))) {
        const args = placeholderArgs(value);
        if (args.length === 0) continue; // no ICU argument → nothing to resolve
        const vars = Object.fromEntries(args.map((a) => [a, 1]));
        const rendered = inst.t(key, { ...vars, ns: 'common' });
        // A correctly-rendered ICU string has substituted every `{arg}` for its value;
        // any surviving ICU-argument token (or a `{{ }}` token rendered literally) is
        // an un-interpolated placeholder — the #741 / siblings bug.
        if (placeholderArgs(rendered).length > 0 || rendered.includes('{{')) {
          offenders.push(`${key} -> "${rendered}"`);
        }
      }
      expect(offenders).toEqual([]);
    },
  );
});
