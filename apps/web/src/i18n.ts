import { initReactI18next } from 'react-i18next';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';
import ICU from 'i18next-icu';

void i18next
  .use(ICU)
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: { 'fr-CA': ['fr', 'en'], default: ['en'] },
    supportedLngs: ['en', 'fr'],
    load: 'currentOnly',
    ns: ['common'],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    backend: { loadPath: '/locales/{{lng}}/{{ns}}.json' },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
    // In vitest (happy-dom) there is no dev server serving /locales/*.json,
    // so HttpBackend fails with ECONNREFUSED and useSuspense (default true)
    // keeps every <Trans>-using component suspended forever → renders empty
    // DOM. In test mode, render synchronously with translation keys as
    // fallback. Prod/dev keep Suspense semantics (wait for loaded resources).
    react: { useSuspense: import.meta.env.MODE !== 'test' },
  });

i18next.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  document.documentElement.dir = ['ar', 'fa', 'he', 'ur'].some((rtl) => lng.startsWith(rtl))
    ? 'rtl'
    : 'ltr';
});

export const i18n = i18next;
export default i18n;
