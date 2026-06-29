import { LANGUAGES, useLanguageStore } from './language-store';

describe('useLanguageStore', () => {
  beforeEach(() => {
    useLanguageStore.setState({ language: 'fr', _lastModified: 0 });
  });

  it('defaults to French', () => {
    expect(useLanguageStore.getState().language).toBe('fr');
  });

  it('changes language', () => {
    useLanguageStore.getState().changeLanguage('en');
    expect(useLanguageStore.getState().language).toBe('en');
  });

  it('updates _lastModified on change', () => {
    const before = useLanguageStore.getState()._lastModified;
    useLanguageStore.getState().changeLanguage('en');
    expect(useLanguageStore.getState()._lastModified).toBeGreaterThan(before);
  });

  it('returns current language object', () => {
    const lang = useLanguageStore.getState().getCurrentLanguage();
    expect(lang.code).toBe('fr');
  });

  it('returns French when unknown code is set', () => {
    useLanguageStore.setState({ language: 'unknown' });
    const lang = useLanguageStore.getState().getCurrentLanguage();
    // Falls back to first language (French)
    expect(lang.code).toBe('fr');
  });
});

describe('LANGUAGES', () => {
  it('contains French and English', () => {
    const codes = LANGUAGES.map((l) => l.code);
    expect(codes).toContain('fr');
    expect(codes).toContain('en');
  });
});
