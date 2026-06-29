import { createContext, useContext } from 'react';
import type { DragControls } from 'motion/react';

const OverlayDragCtx = createContext<DragControls | null>(null);
export const OverlayDragProvider = OverlayDragCtx.Provider;
export function useOverlayDragControls() {
  return useContext(OverlayDragCtx);
}
