import { useTranslation } from 'react-i18next';

// ═══════════════════════════════════════════════════════════════════════════
// Keyword arrays for cmdk filtering in the command palette
// ═══════════════════════════════════════════════════════════════════════════

const KEYWORD_HIDE_KEY = 'commandPalette.keywords.hide';
const KEYWORD_SHOW_KEY = 'commandPalette.keywords.show';
const KEYWORD_TOGGLE_KEY = 'commandPalette.keywords.toggle';

export function useCommandKeywords() {
  const { t } = useTranslation();

  const keywordHome = [t('commandPalette.keywords.home'), t('commandPalette.keywords.homeAlt')];
  const keywordAtlas = [
    t('commandPalette.keywords.atlas'),
    t('commandPalette.keywords.munin'),
    t('commandPalette.keywords.knowledge'),
    t('commandPalette.keywords.base'),
  ];
  const keywordLab = [
    t('commandPalette.keywords.lab'),
    t('commandPalette.keywords.hugin'),
    t('commandPalette.keywords.tools'),
  ];
  const keywordTheme = [
    t('commandPalette.keywords.theme'),
    t('commandPalette.keywords.dark'),
    t('commandPalette.keywords.light'),
    t('commandPalette.keywords.mode'),
  ];
  const keywordLanguage = [
    t('commandPalette.keywords.language'),
    t('commandPalette.keywords.french'),
    t('commandPalette.keywords.english'),
  ];
  const keywordTabs = [
    t('commandPalette.keywords.tabs'),
    t(KEYWORD_HIDE_KEY),
    t(KEYWORD_SHOW_KEY),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordSidebar = [
    t('commandPalette.keywords.sidebar'),
    t(KEYWORD_HIDE_KEY),
    t(KEYWORD_SHOW_KEY),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordActivityBar = [
    t('commandPalette.keywords.activityBar'),
    t(KEYWORD_HIDE_KEY),
    t(KEYWORD_SHOW_KEY),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordStatusBar = [
    t('commandPalette.keywords.statusBar'),
    t(KEYWORD_HIDE_KEY),
    t(KEYWORD_SHOW_KEY),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordMenuBar = [
    t('commandPalette.keywords.menuBar'),
    t(KEYWORD_HIDE_KEY),
    t(KEYWORD_SHOW_KEY),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordFiltersPanel = [
    t('commandPalette.keywords.filters'),
    t('commandPalette.keywords.sidebar'),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordNotesPanel = ['notes', t('commandPalette.keywords.sidebar'), t(KEYWORD_TOGGLE_KEY)];
  const keywordFocus = [
    t('commandPalette.keywords.focus'),
    t('commandPalette.keywords.zen'),
    t('commandPalette.keywords.fullscreen'),
    t(KEYWORD_HIDE_KEY),
    t(KEYWORD_TOGGLE_KEY),
  ];
  const keywordKeybindings = [
    t('commandPalette.keywords.keybindings'),
    t('commandPalette.keywords.shortcuts'),
    t('commandPalette.keywords.keyboard'),
  ];
  const keywordProfile = [
    t('commandPalette.keywords.profile'),
    t('commandPalette.keywords.account'),
    t('commandPalette.keywords.avatar'),
    t('commandPalette.keywords.password'),
  ];
  const keywordSettings = [
    t('commandPalette.keywords.settings'),
    t('commandPalette.keywords.preferences'),
    t('commandPalette.keywords.config'),
  ];

  return {
    keywordHome,
    keywordAtlas,
    keywordLab,
    keywordTheme,
    keywordLanguage,
    keywordTabs,
    keywordSidebar,
    keywordActivityBar,
    keywordStatusBar,
    keywordMenuBar,
    keywordFiltersPanel,
    keywordNotesPanel,
    keywordFocus,
    keywordKeybindings,
    keywordProfile,
    keywordSettings,
  };
}
