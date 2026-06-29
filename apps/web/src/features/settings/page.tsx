import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  Activity,
  Bell,
  Columns2,
  Database,
  Globe,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  Maximize,
  Navigation,
  Palette,
  PanelBottom,
  PanelTop,
  Puzzle,
  Route,
  Rows3,
  UserCircle,
  UserPlus,
} from 'lucide-react';

import { type SectionItem, SectionsLayout } from '@/components/modules/layout';
import { Button } from '@/components/ui';
import { useGuestGuard } from '@/hooks';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';

import { AboutSection } from './components/about-section';
import { ActivityBarSection } from './components/activity-bar-section';
import { AppearanceSection } from './components/appearance-section';
import { BottomPanelSection } from './components/bottom-panel-section';
import { DataSection } from './components/data-section';
import { DensitySection } from './components/density-section';
import { FocusSection } from './components/focus-section';
import { KeybindingsSection } from './components/keybindings-section';
import { LanguageSection } from './components/language-section';
import { MenuBarSection } from './components/menu-bar-section';
import { ModuleSettingsSection } from './components/module-settings-section';
import { NavigationSection } from './components/navigation-section';
import { NotificationsSection } from './components/notifications-section';
import { ProfilesSection } from './components/profiles-section';
import { SidebarModeSection } from './components/sidebar-mode-section';
import { SplitViewSection } from './components/split-view-section';
import { StatusBarSection } from './components/status-bar-section';
import { ToursSection } from './components/tours-section';

// ═══════════════════════════════════════════════════════════════════════════
// SETTINGS PAGE - Application settings
// VS Code-inspired layout: sidebar TOC + search + scrollable content
// ═══════════════════════════════════════════════════════════════════════════

// System pages use the theme's native --color-primary (no custom accent)

// Sections visible only in IDE layout — hidden in classic layout
const IDE_ONLY_SECTION_IDS = new Set(['focus', 'navigation', 'menu-bar']);

export function SettingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isReadOnly } = useGuestGuard();
  const layoutMode = useWorkspaceStore((s) => s.layoutMode);
  const isIde = layoutMode === 'ide';

  // ─── Settings sections for TOC navigation ───
  const hasModuleSettings = registry.getSettings().length > 0;

  const sections: SectionItem[] = [
    {
      id: 'appearance',
      icon: Palette,
      labelKey: 'settingsPage.appearance',
      keywords: [
        'theme',
        'dark',
        'light',
        'dim',
        'onyx',
        'thème',
        'sombre',
        'clair',
        'preset',
        'odin',
        'rose',
        'jade',
        'ocean',
        'amber',
        'coral',
        'slate',
        'accent',
        'accentuation',
        'couleur',
      ],
    },
    {
      id: 'language',
      icon: Globe,
      labelKey: 'settingsPage.language',
      keywords: ['language', 'langue', 'french', 'english', 'français', 'anglais'],
    },
    {
      id: 'density',
      icon: Rows3,
      labelKey: 'settingsPage.densitySizing',
      keywords: ['density', 'font', 'size', 'compact', 'densité', 'taille', 'police', 'icon'],
    },
    {
      id: 'notifications',
      icon: Bell,
      labelKey: 'settingsPage.notifications',
      keywords: ['notification', 'alert', 'alerte'],
    },
    {
      id: 'focus',
      icon: Maximize,
      labelKey: 'settingsPage.focusMode',
      keywords: ['focus', 'distraction', 'zen'],
    },
    {
      id: 'navigation',
      icon: Navigation,
      labelKey: 'settingsPage.navigation',
      keywords: ['breadcrumb', 'navigation', 'fil', 'ariane'],
    },
    {
      id: 'status-bar',
      icon: PanelBottom,
      labelKey: 'settingsPage.statusBar',
      keywords: ['status', 'bar', 'barre', 'statut', 'network', 'réseau', 'online', 'offline'],
    },
    {
      id: 'menu-bar',
      icon: PanelTop,
      labelKey: 'settingsPage.menuBarSection',
      keywords: ['menu', 'bar', 'barre', 'menu bar', 'navigation', 'platform'],
    },
    {
      id: 'sidebar-mode',
      icon: Layers,
      labelKey: 'settingsPage.sidebarMode',
      keywords: [
        'sidebar',
        'barre',
        'latérale',
        'overlay',
        'dock',
        'float',
        'superposer',
        'ancrer',
      ],
    },
    {
      id: 'bottom-panel',
      icon: Activity,
      labelKey: 'settingsPage.bottomPanel',
      keywords: ['bottom', 'panel', 'panneau', 'activity', 'log', 'activité', 'journal'],
    },
    {
      id: 'split-view',
      icon: Columns2,
      labelKey: 'settingsPage.splitView',
      keywords: [
        'split',
        'scinder',
        'diviser',
        'editor',
        'group',
        'side by side',
        'côte à côte',
        'multi',
      ],
    },
    {
      id: 'activity-bar',
      icon: LayoutGrid,
      labelKey: 'settingsPage.activityBar',
      keywords: ['activity', 'bar', 'barre', 'activité', 'sidebar', 'explorer'],
    },
    {
      id: 'keybindings',
      icon: Keyboard,
      labelKey: 'settingsPage.keybindings',
      keywords: ['keyboard', 'shortcut', 'key', 'raccourci', 'clavier', 'binding'],
    },
    {
      id: 'profiles',
      icon: UserCircle,
      labelKey: 'settingsPage.profiles',
      keywords: [
        'profile',
        'profil',
        'workspace',
        'save',
        'export',
        'import',
        'sauvegarder',
        'configuration',
      ],
    },
    {
      id: 'tours',
      icon: Route,
      labelKey: 'settingsPage.tours',
      keywords: [
        'tour',
        'visite',
        'guide',
        'tutoriel',
        'tutorial',
        'onboarding',
        'replay',
        'rejouer',
      ],
    },
    {
      id: 'data',
      icon: Database,
      labelKey: 'settingsPage.data',
      keywords: [
        'data',
        'données',
        'export',
        'supprimer',
        'delete',
        'account',
        'compte',
        'gdpr',
        'rgpd',
      ],
    },
    ...(hasModuleSettings
      ? [
          {
            id: 'module-settings',
            icon: Puzzle,
            labelKey: 'settingsPage.moduleSettings',
            keywords: ['module', 'plugin', 'extension', 'paramètres'],
          },
        ]
      : []),
    {
      id: 'about',
      icon: Info,
      labelKey: 'settingsPage.about',
      keywords: ['about', 'version', 'info', 'à propos'],
    },
  ];

  const visibleSections = isIde
    ? sections
    : sections.filter((s) => !IDE_ONLY_SECTION_IDS.has(s.id));

  return (
    <SectionsLayout title={t('settingsPage.title')} iconName="settings" sections={visibleSections}>
      {(filteredSectionIds) => (
        <>
          {isReadOnly && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm">
              <span className="flex-1 text-muted-foreground">{t('guest.settingsHint')}</span>
              <Button
                size="xs"
                onClick={() => void navigate('/register')}
                className="shrink-0 gap-1.5"
              >
                <UserPlus className="h-3 w-3" />
                {t('guest.signUp')}
              </Button>
            </div>
          )}
          {/* Guests get a programmatically-disabled fieldset (CONVENTIONS §Guest
              access / WCAG 2.1.1): disabled native controls leave the tab order and
              expose disabled semantics to AT — pointer-events alone only blocks the
              mouse and lets keyboard users still operate the controls. */}
          <fieldset
            disabled={isReadOnly}
            className={cn('m-0 border-0 p-0', isReadOnly && 'opacity-60')}
          >
            {filteredSectionIds.includes('appearance') && <AppearanceSection />}
            {filteredSectionIds.includes('language') && <LanguageSection />}
            {filteredSectionIds.includes('density') && <DensitySection />}
            {filteredSectionIds.includes('notifications') && <NotificationsSection />}
            {isIde && filteredSectionIds.includes('focus') && <FocusSection />}
            {isIde && filteredSectionIds.includes('navigation') && <NavigationSection />}
            {filteredSectionIds.includes('status-bar') && <StatusBarSection />}
            {isIde && filteredSectionIds.includes('menu-bar') && <MenuBarSection />}
            {filteredSectionIds.includes('sidebar-mode') && <SidebarModeSection />}
            {filteredSectionIds.includes('bottom-panel') && <BottomPanelSection />}
            {filteredSectionIds.includes('split-view') && <SplitViewSection />}
            {filteredSectionIds.includes('activity-bar') && <ActivityBarSection />}
            {filteredSectionIds.includes('keybindings') && <KeybindingsSection />}
            {filteredSectionIds.includes('profiles') && <ProfilesSection />}
            {filteredSectionIds.includes('tours') && <ToursSection />}
            {filteredSectionIds.includes('data') && <DataSection />}
            {filteredSectionIds.includes('module-settings') && <ModuleSettingsSection />}
            {filteredSectionIds.includes('about') && <AboutSection />}
          </fieldset>
        </>
      )}
    </SectionsLayout>
  );
}
