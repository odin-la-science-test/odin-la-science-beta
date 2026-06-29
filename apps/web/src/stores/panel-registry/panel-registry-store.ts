import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LOCAL_STORAGE_KEYS } from '../_localStorage-keys';
import { validatedMerge } from '../persist-utils';
import {
  ALL_ZONES,
  cleanPanelsFromOtherZones,
  DEFAULT_ZONES,
  removePanelFromZoneState,
} from './panel-registry-utils';
import type { PanelRegistryState } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// PANEL REGISTRY STORE — Unified panel management for the workspace
// See types.ts for full type definitions, panel-registry-utils.ts for helpers.
// ═══════════════════════════════════════════════════════════════════════════

export const usePanelRegistryStore = create<PanelRegistryState>()(
  persist(
    (set, get) => ({
      panels: {},
      zones: {
        'activity-panel': { ...DEFAULT_ZONES['activity-panel'] },
        primary: { ...DEFAULT_ZONES.primary },
        secondary: { ...DEFAULT_ZONES.secondary },
      },
      panelPlacements: {},
      portalTargets: {},
      filterPanelOpen: {},
      filtersRegistrations: {},
      hiddenFilterGroups: new Set<string>(),
      mobileOverlayTarget: null,

      // ── Filters registrations ──

      registerFilters: (reg, groupId = 'main') => {
        set((s) => ({
          filtersRegistrations: { ...s.filtersRegistrations, [groupId]: reg },
          hiddenFilterGroups: new Set([...s.hiddenFilterGroups].filter((g) => g !== groupId)),
        }));
      },

      unregisterFilters: (moduleKey, groupId = 'main') => {
        const current = get().filtersRegistrations[groupId];
        if (current?.moduleKey === moduleKey) {
          set((s) => {
            const { [groupId]: _, ...rest } = s.filtersRegistrations;
            return { filtersRegistrations: rest };
          });
        }
      },

      hasFiltersRegistered: () => {
        return Object.keys(get().filtersRegistrations).length > 0;
      },

      getFiltersRegistration: (groupId) => {
        return get().filtersRegistrations[groupId] ?? null;
      },

      hideFilterGroup: (groupId) => {
        set((s) => ({
          hiddenFilterGroups: new Set([...s.hiddenFilterGroups, groupId]),
        }));
      },

      unhideFilterGroup: (groupId) => {
        set((s) => ({
          hiddenFilterGroups: new Set([...s.hiddenFilterGroups].filter((g) => g !== groupId)),
        }));
      },

      showOnlyFilterGroup: (groupId) => {
        set((s) => ({
          hiddenFilterGroups: new Set(
            Object.keys(s.filtersRegistrations).filter((g) => g !== groupId),
          ),
        }));
      },

      clearHiddenFilterGroups: () => {
        set({ hiddenFilterGroups: new Set<string>() });
      },

      setMobileOverlayTarget: (el) => set({ mobileOverlayTarget: el }),

      // ── Registration ──

      registerPanel: (panel) => {
        const state = get();
        // Use persisted placement if available, otherwise use the panel's default
        const zone = state.panelPlacements[panel.id] ?? panel.zone;
        const updatedPanel = { ...panel, zone };

        set((s) => ({
          panels: { ...s.panels, [panel.id]: updatedPanel },
        }));

        // If it's an app panel and the zone has this panel in its stack, ensure zone is synced
        // For module panels, they get added to the stack when explicitly opened
      },

      unregisterPanel: (panelId) => {
        set((s) => {
          const { [panelId]: _, ...restPanels } = s.panels;

          // Also remove from any zone stacks
          const newZones = { ...s.zones };
          for (const zone of ALL_ZONES) {
            if (newZones[zone].stack.includes(panelId)) {
              newZones[zone] = removePanelFromZoneState(newZones[zone], panelId);
            }
          }

          return { panels: restPanels, zones: newZones };
        });
      },

      // ── Zone management ──

      openZone: (zone) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: { ...s.zones[zone], isOpen: true },
          },
        }));
      },

      closeZone: (zone) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: { ...s.zones[zone], isOpen: false },
          },
        }));
      },

      toggleZone: (zone) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: { ...s.zones[zone], isOpen: !s.zones[zone].isOpen },
          },
        }));
      },

      addToZone: (zone, panelId) => {
        set((s) => {
          const zs = s.zones[zone];
          if (zs.stack.includes(panelId)) {
            if (zs.isOpen && zs.activeTab === panelId) return s;
            return {
              zones: {
                ...s.zones,
                [zone]: { ...zs, activeTab: panelId, isOpen: true },
              },
            };
          }

          // Remove from other zones first (a panel should only live in one zone)
          const newZones = cleanPanelsFromOtherZones(s.zones, new Set([panelId]), zone);

          return {
            zones: {
              ...newZones,
              [zone]: {
                ...zs,
                stack: [...zs.stack, panelId],
                activeTab: panelId,
                isOpen: true,
              },
            },
          };
        });
      },

      removeFromZone: (zone, panelId) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: removePanelFromZoneState(s.zones[zone], panelId),
          },
        }));
      },

      setZoneStack: (zone, panelIds) => {
        set((s) => {
          const newZones = cleanPanelsFromOtherZones(s.zones, new Set(panelIds), zone);
          return {
            zones: {
              ...newZones,
              [zone]: {
                ...s.zones[zone],
                stack: panelIds,
                activeTab: panelIds[0] ?? null,
                isOpen: panelIds.length > 0,
              },
            },
          };
        });
      },

      setActiveTab: (zone, panelId) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: { ...s.zones[zone], activeTab: panelId },
          },
        }));
      },

      toggleViewMode: (zone) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: {
              ...s.zones[zone],
              viewMode: s.zones[zone].viewMode === 'tabs' ? 'stacked' : 'tabs',
            },
          },
        }));
      },

      setViewMode: (zone, mode) => {
        set((s) => ({
          zones: {
            ...s.zones,
            [zone]: { ...s.zones[zone], viewMode: mode },
          },
        }));
      },

      // ── Panel movement ──

      movePanel: (panelId, toZone) => {
        const state = get();
        const panel = state.panels[panelId];
        if (!panel) return;

        const fromZone = panel.zone;
        if (fromZone === toZone) return;

        const newZs = state.zones[toZone];

        set({
          panels: {
            ...state.panels,
            [panelId]: { ...panel, zone: toZone },
          },
          zones: {
            ...state.zones,
            [fromZone]: removePanelFromZoneState(state.zones[fromZone], panelId),
            [toZone]: {
              ...newZs,
              stack: [...newZs.stack, panelId],
              activeTab: panelId,
              isOpen: true,
            },
          },
          panelPlacements: {
            ...state.panelPlacements,
            [panelId]: toZone,
          },
        });
      },

      reorderInZone: (zone, fromIndex, toIndex) => {
        set((s) => {
          const zs = s.zones[zone];
          const newStack = [...zs.stack];
          const [removed] = newStack.splice(fromIndex, 1);
          // removed! is safe: splice(fromIndex, 1) on a non-empty stack always returns one element
          newStack.splice(toIndex, 0, removed!);
          return {
            zones: {
              ...s.zones,
              [zone]: { ...zs, stack: newStack },
            },
          };
        });
      },

      // ── Toggle behaviors ──

      togglePanel: (panelId, zone) => {
        const state = get();
        const zs = state.zones[zone];

        if (zs.stack.includes(panelId)) {
          if (zs.stack.length === 1) {
            // Single panel — toggle zone open/closed
            set({
              zones: {
                ...state.zones,
                [zone]: { ...zs, isOpen: !zs.isOpen },
              },
            });
          } else {
            // Multi-panel — if it's already the active tab, close the zone
            // Otherwise just switch to it
            if (zs.activeTab === panelId) {
              set({
                zones: {
                  ...state.zones,
                  [zone]: { ...zs, isOpen: !zs.isOpen },
                },
              });
            } else {
              set({
                zones: {
                  ...state.zones,
                  [zone]: { ...zs, activeTab: panelId, isOpen: true },
                },
              });
            }
          }
        } else {
          // Panel not in zone — replace stack with just this panel
          set({
            zones: {
              ...state.zones,
              [zone]: {
                ...zs,
                stack: [panelId],
                activeTab: panelId,
                isOpen: true,
              },
            },
          });
        }
      },

      stackPanel: (panelId, zone) => {
        const state = get();
        const zs = state.zones[zone];

        if (zs.stack.includes(panelId)) {
          // Already in stack — remove it (toggle off)
          set({
            zones: {
              ...state.zones,
              [zone]: removePanelFromZoneState(zs, panelId),
            },
          });
        } else {
          // Not in stack — add it
          const newStack = [...zs.stack, panelId];
          set({
            zones: {
              ...state.zones,
              [zone]: {
                ...zs,
                stack: newStack,
                activeTab: panelId,
                isOpen: true,
              },
            },
          });
        }
      },

      // ── Portal targets (runtime only) ──

      setPortalTarget: (panelId, groupId, el) => {
        set((s) => ({
          portalTargets: {
            ...s.portalTargets,
            [panelId]: { ...s.portalTargets[panelId], [groupId]: el },
          },
        }));
      },

      getPortalTarget: (panelId, groupId) => {
        return get().portalTargets[panelId]?.[groupId] ?? null;
      },

      // ── Filter panel open state ──

      setFilterPanelOpen: (moduleKey, open) => {
        set((s) => ({
          filterPanelOpen: { ...s.filterPanelOpen, [moduleKey]: open },
        }));
      },

      getFilterPanelOpen: (moduleKey) => {
        return get().filterPanelOpen[moduleKey] ?? false;
      },

      // ── Queries ──

      getPanelsForZone: (zone) => {
        const state = get();
        return Object.values(state.panels)
          .filter((p) => p.zone === zone)
          .sort((a, b) => (a.priority ?? 50) - (b.priority ?? 50));
      },

      isInZoneStack: (zone, panelId) => {
        return get().zones[zone].stack.includes(panelId);
      },

      getActivePanel: (zone) => {
        const zs = get().zones[zone];
        if (!zs.isOpen || zs.stack.length === 0) return null;
        return zs.activeTab ?? zs.stack[0] ?? null;
      },

      getRenderableActivePanel: (zone) => {
        const id = get().getActivePanel(zone);
        // Gate on registration (panels[id]), NOT on renderComponent: a registered
        // isPortal panel (tools / <module>-detail) is legitimately renderable.
        return id && get().panels[id] ? id : null;
      },

      getZoneForPanel: (panelId, fallback) => {
        const state = get();
        // User placement override wins
        if (state.panelPlacements[panelId]) return state.panelPlacements[panelId];
        // Then the registered panel's zone
        const panel = state.panels[panelId];
        if (panel) return panel.zone;
        // Final fallback
        return fallback ?? 'primary';
      },

      resetToDefaults: () => {
        set({
          zones: {
            'activity-panel': { ...DEFAULT_ZONES['activity-panel'] },
            primary: { ...DEFAULT_ZONES.primary },
            secondary: { ...DEFAULT_ZONES.secondary },
          },
          panelPlacements: {},
        });
      },
    }),
    {
      name: LOCAL_STORAGE_KEYS.panelRegistry,
      version: 3,
      partialize: (state) => ({
        zones: state.zones,
        panelPlacements: state.panelPlacements,
        filterPanelOpen: state.filterPanelOpen,
        // Don't persist panels, portalTargets, filtersRegistrations, hiddenFilterGroups — runtime-only
      }),
      // Build-phase, zero real users (AGENTS.local rewrite-over): no incremental
      // migration ladder, and no legacy import from the old module-filters-store —
      // any persisted state below v3 is discarded and rehydrated from defaults.
      // Start a real, additive migrate() here once real users land.
      migrate: () => ({}),
      // AgDR-0050 Tier-1: validate the rehydrated blob on every load (catches
      // current-version corruption that migrate misses) and reset on mismatch.
      merge: validatedMerge<PanelRegistryState>(),
    },
  ),
);
