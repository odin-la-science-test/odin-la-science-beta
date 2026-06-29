export {
  type ActivityBarItem,
  type ActivityBarItemId,
  type ActivityBarPosition,
  useActivityBarStore,
} from './activity-bar-store';
export { getAvatarUrl, useAuthStore, type User } from './auth-store';
export {
  type ActivityLogEntry,
  type BottomPanelAlignment,
  type BottomPanelTab,
  type BuiltinTab,
  type DynamicBottomTab,
  useBottomPanelStore,
} from './bottom-panel-store';
export { useCollectionView, useCollectionViewStore } from './collection-view-store';
export { type PaletteMode, useCommandPaletteStore } from './command-palette-store';
export {
  DEFAULT_SHORTCUTS,
  type ShortcutConfig,
  useDashboardStore,
  type WidgetConfig,
  type WidgetId,
} from './dashboard-store';
export { type EditorGroup, type SplitDirection, useEditorGroupsStore } from './editor-groups-store';
export { useHistoryStore } from './history-store';
export {
  formatKeyCombo,
  type KeybindingActionId,
  type KeybindingEntry,
  type KeyCombo,
  useKeybindingsStore,
} from './keybindings-store';
export { getLanguageLabel, LANGUAGES, useLanguageStore } from './language-store';
export { useLayoutStore } from './layout-store';
export { useModuleAccessStore } from './module-access-store';
export { useModuleCollectionStore } from './module-collection-store';
export { useModuleSettingsStore } from './module-settings-store';
export { type ModuleToolbarRegistration, useModuleToolbarStore } from './module-toolbar-store';
export { useIsUserOnline, useOnlineUsersStore } from './online-users-store';
export {
  type PanelCategory,
  type PanelRegistration,
  type PanelZone,
  type SidebarViewMode,
  type SidebarZoneState,
  usePanelRegistryStore,
} from './panel-registry-store';
export {
  getProfileDisplayName,
  PROFILE_ICONS,
  type ProfileIconId,
  type ProfileSnapshot,
  useProfilesStore,
  type WorkspaceProfile,
} from './profiles-store';
export { applySnapshot, captureSnapshot } from './profiles-utils';
export { useProgressStore } from './progress-store';
export { type SidebarMode, useSidebarModeStore } from './sidebar-mode-store';
export { useSidebarStore } from './sidebar-store';
export {
  type StatusBarItem,
  type StatusBarItemPosition,
  useStatusBarStore,
} from './status-bar-store';
export {
  type Tab,
  TAB_GROUP_COLORS,
  type TabGroup,
  type TabGroupColorId,
  useTabsStore,
} from './tabs-store';
export { type Density, useThemeStore } from './theme-store';
export { useTourStore } from './tour-store';
export { useViewStore } from './view-store';
export { type ModuleContext, type RecentModule, useWorkspaceStore } from './workspace-store';
export type { WorkspaceSnapshot } from '@/lib/workspace-snapshot';
