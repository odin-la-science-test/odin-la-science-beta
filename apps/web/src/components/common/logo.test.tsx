import { createInstance } from 'i18next';
import ICU from 'i18next-icu';
import { describe, expect, it } from 'vitest';

import enCommon from '../../../public/locales/en/common.json';
import frCommon from '../../../public/locales/fr/common.json';

// #741 — the /login logo alt text must render real interpolated text, not a
// literal `{{name}}` placeholder. Root cause: the app runs i18next with the ICU
// backend (src/i18n.ts), and ICU uses SINGLE braces `{name}`; a double-brace
// `{{name}}` value is treated as escaped literal text by the ICU parser, so the
// interpolation value is ignored. This guards the committed locale values
// against regressing to the double-brace (i18next default) syntax.
async function makeIcuInstance(lng: 'en' | 'fr', resources: Record<string, unknown>) {
  const instance = createInstance();
  await instance.use(ICU).init({
    lng,
    fallbackLng: 'en',
    ns: ['common'],
    defaultNS: 'common',
    resources: { [lng]: { common: resources } },
    interpolation: { escapeValue: false },
  });
  return instance;
}

describe('common.logoAlt — ICU interpolation (#741)', () => {
  it('interpolates {name} in the EN locale (no literal braces)', async () => {
    const i18n = await makeIcuInstance('en', enCommon);
    const alt = i18n.t('common.logoAlt', { name: 'Odin La Science' });

    expect(alt).toContain('Odin La Science');
    expect(alt).not.toContain('{{');
    expect(alt).not.toContain('{name');
  });

  it('interpolates {name} in the FR locale (no literal braces)', async () => {
    const i18n = await makeIcuInstance('fr', frCommon);
    const alt = i18n.t('common.logoAlt', { name: 'Odin La Science' });

    expect(alt).toContain('Odin La Science');
    expect(alt).not.toContain('{{');
    expect(alt).not.toContain('{name');
  });
});
