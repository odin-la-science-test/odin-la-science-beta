// ═══════════════════════════════════════════════════════════════════════════
// localStorage KEY INVENTORY — AgDR-0050 §`persist` convention #4.
//
// Single source of truth for every localStorage key written by a Zustand
// `persist` store. Keys MUST NOT collide (a shared key destroys both stores).
// Adding a persisted store? Add its key here and reference it from the store
// (`name: LOCAL_STORAGE_KEYS.<x>`) rather than inlining a string literal.
// ═══════════════════════════════════════════════════════════════════════════

export const LOCAL_STORAGE_KEYS = {
  activityBar: 'ols-activity-bar',
  adminView: 'ols-admin-view',
  auth: 'auth-storage',
  bottomPanel: 'ols-bottom-panel',
  canvasLayout: 'canvas-layout-storage',
  collectionView: 'collection-view-storage',
  dashboard: 'ols-dashboard',
  editorGroups: 'ols-editor-groups',
  keybindings: 'ols-keybindings',
  language: 'language-storage',
  layout: 'ols-layout',
  moduleSettings: 'ols-module-settings',
  panelRegistry: 'ols-panel-registry',
  profiles: 'ols-profiles',
  sidebar: 'sidebar-storage',
  sidebarMode: 'ols-sidebar-mode',
  tabs: 'ols-tabs',
  theme: 'theme-storage',
  tour: 'tour-storage',
  view: 'view-storage',
  whatsNew: 'ols-whats-new',
  workspace: 'ols-workspace',
} as const;
