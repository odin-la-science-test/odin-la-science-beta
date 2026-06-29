import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

// ═══════════════════════════════════════════════════════════════════════════
// CANVAS LAYOUT STORE (AgDR-0232 / AgDR-LOCAL-0037 §3) — the per-user node
// position cache for the `graph` view. Mirrors collection-view-store.ts (the
// Zustand + localStorage + validate-and-reset persistence pattern, AgDR-0050).
//
// A node's coordinate is *per-user VIEW STATE*, never record content
// (AgDR-LOCAL-0037 §3 — analogous to a window position): moving a node, even one
// that points at a SIGNED ELN entry, mutates no record and is journaled nowhere.
// Only the *edge set* is overlay data (the EntityLink super-table).
//
// This store is the optimistic client cache: drags write here immediately (no
// network round-trip to re-render), while the backend `PUT /canvas-layouts`
// debounced sync makes the position durable + cross-device. Keyed by
// `canvasKey` (the collection's persistence key) then by `entityType:entityId`
// (the AgDR-0231 canonical slug of the positioned node) — so two entities that
// share a raw id across types never collide.
// ═══════════════════════════════════════════════════════════════════════════

/** A node's position (+ optional size) on a canvas. */
export interface CanvasNodePosition {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

/** `entityType:entityId` → position, scoped under one `canvasKey`. */
type CanvasPositions = Record<string, CanvasNodePosition>;

interface CanvasLayoutState {
  /** Per-canvas node positions, keyed `entityType:entityId`. */
  byCanvas: Record<string, CanvasPositions>;
  /** Cache one node's position for a canvas (optimistic, on drag). */
  setPosition: (
    canvasKey: string,
    entityType: string,
    entityId: number,
    position: CanvasNodePosition,
  ) => void;
  /** Replace every cached position for a canvas (e.g. after an auto-layout run). */
  setCanvasPositions: (canvasKey: string, positions: CanvasPositions) => void;
}

/** The composite node key — `entityType:entityId` (AgDR-0231 canonical slug). */
export function canvasNodeKey(entityType: string, entityId: number): string {
  return `${entityType}:${entityId}`;
}

export const useCanvasLayoutStore = create<CanvasLayoutState>()(
  persist(
    (set) => ({
      byCanvas: {},
      setPosition: (canvasKey, entityType, entityId, position) =>
        set((state) => ({
          byCanvas: {
            ...state.byCanvas,
            [canvasKey]: {
              ...state.byCanvas[canvasKey],
              [canvasNodeKey(entityType, entityId)]: position,
            },
          },
        })),
      setCanvasPositions: (canvasKey, positions) =>
        set((state) => ({
          byCanvas: { ...state.byCanvas, [canvasKey]: positions },
        })),
    }),
    { name: LOCAL_STORAGE_KEYS.canvasLayout, merge: validatedMerge<CanvasLayoutState>() },
  ),
);

/** Subscribe to the cached positions for one canvas (re-renders on change). */
export function useCanvasPositions(canvasKey: string): CanvasPositions {
  return useCanvasLayoutStore((s) => s.byCanvas[canvasKey] ?? EMPTY_POSITIONS);
}

// A stable empty reference so the selector does not return a fresh object each
// render (which would defeat zustand's referential-equality bail-out).
const EMPTY_POSITIONS: CanvasPositions = {};
