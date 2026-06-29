import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import i18n from '@/i18n';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

export interface Language {
  code: string;
  flag: string;
}

export const LANGUAGES: Language[] = [
  { code: 'fr', flag: '🇫🇷' },
  { code: 'en', flag: '🇬🇧' },
];

/**
 * Resolve a language code to its display label. Single source of truth — UI
 * surfaces (settings, command palette, manage/quick menus) must NOT re-declare
 * this switch. Unknown codes fall back to the upper-cased code.
 * Uses a `switch` (not key interpolation) per the i18n type-safety rule.
 */
export function getLanguageLabel(code: string, t: (key: string) => string): string {
  switch (code) {
    case 'fr':
      return t('settings.languages.french');
    case 'en':
      return t('settings.languages.english');
    default:
      return code.toUpperCase();
  }
}

interface LanguageState {
  language: string;
  _lastModified: number;
  changeLanguage: (langCode: string) => void;
  initLanguage: () => void;
  getCurrentLanguage: () => Language;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: 'fr',
      _lastModified: 0,

      changeLanguage: (langCode) => {
        set({ language: langCode, _lastModified: Date.now() });
        void i18n.changeLanguage(langCode);
      },

      initLanguage: () => {
        const lang = get().language;
        void i18n.changeLanguage(lang);
      },

      getCurrentLanguage: () => {
        const code = get().language;
        return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]!;
      },
    }),
    {
      name: LOCAL_STORAGE_KEYS.language,
      version: 0,
      merge: validatedMerge<LanguageState>(),
    },
  ),
);
