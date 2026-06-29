// Re-export from refactored sidebar module — keeps all existing import paths working.
export type {
  PanelRenderer,
  UnifiedSidebarContentProps,
  UnifiedSidebarContextValue,
} from './sidebar';
export {
  getPanelRenderer,
  registerPanelRenderer,
  SidebarEdgeDropZones,
  UnifiedSidebarContent,
  useSidebarDndOverlay,
  useUnifiedSidebarContext,
} from './sidebar';
