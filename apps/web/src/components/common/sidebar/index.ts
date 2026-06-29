// Sidebar barrel — re-exports all public API from the sidebar module

export { OverlayDragProvider, useOverlayDragControls } from './overlay-drag-context';
export { UnifiedSidebarContent } from './sidebar-content';
export {
  getPanelRenderer,
  registerPanelRenderer,
  UnifiedSidebarContext,
  useUnifiedSidebarContext,
} from './sidebar-context';
export { useSidebarDndOverlay } from './sidebar-dnd-overlay';
export { SidebarEdgeDropZones } from './sidebar-edge-drop-zones';
export type {
  PanelRenderer,
  UnifiedSidebarContentProps,
  UnifiedSidebarContextValue,
} from './types';
