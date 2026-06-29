import type { CrudModuleApi } from '@/api/module-api-factory';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE COMMAND REGISTRY — the single source of REST paths for undo/redo replay
// (AgDR-0197 §4 + AgDR-0231)
//
// The undo/redo resolver replays a command by re-issuing the inverse mutation.
// It MUST NOT rebuild `/{slug}/{id}` URLs from a re-typed string: that string
// drifts from the backend `@Controller` path (`inventory-items` vs the real
// `inventory/items`, `calendar` vs `calendar/events`, …) and every replay 404s.
//
// Instead, each CRUD module registers its orval-backed `CrudModuleApi` here, keyed
// on its canonical registry scope (the module id — AgDR-0231 §2: one identifier,
// derived from the registry, write AND read). The orval api already encodes the
// truthful contract URLs (AgDR-0080), so it is the single source of the REST path
// — the resolver / replay-guard call `api.restore/delete/update/getById`, never a
// hand-built URL. Registration happens at module import time (the top-level
// `createCrudHooks(...)` in each feature's hooks.ts), so the port is present
// before any undo can target that scope (Ctrl+Z resolves the active route's scope,
// whose hooks are already imported).
// ═══════════════════════════════════════════════════════════════════════════

/** The CRUD surface the undo/redo resolver and replay-guard replay against. */
export interface ModuleCommandPort {
  /**
   * The module's orval-backed CRUD api — the single source of the REST paths.
   * The resolver replays undo/redo by calling its methods; never by rebuilding
   * `/{slug}/{id}` URLs that drift from the backend route.
   */
  api: CrudModuleApi<{ id: number }, unknown, unknown>;
  /** TanStack query-key root to invalidate after a replay (the createKeys namespace). */
  queryKeyRoot: string;
}

const ports = new Map<string, ModuleCommandPort>();

/**
 * Register a module's command port under its canonical scope (the registry id).
 * Called once per module at `createCrudHooks` time. The generic api is stored
 * under the erased `{ id: number }` shape — the resolver only ever calls
 * id-and-payload methods, so the per-module create/update types are not needed
 * at replay time (the one cast is confined here).
 */
export function registerModuleCommandPort<T extends { id: number }, TCreate, TUpdate>(
  scope: string,
  api: CrudModuleApi<T, TCreate, TUpdate>,
  queryKeyRoot: string,
): void {
  ports.set(scope, {
    api: api as unknown as CrudModuleApi<{ id: number }, unknown, unknown>,
    queryKeyRoot,
  });
}

/** Look up a registered command port; undefined if the module never registered one. */
export function getModuleCommandPort(scope: string): ModuleCommandPort | undefined {
  return ports.get(scope);
}

/**
 * All registered command-port scopes. Used by the AgDR-0231 §4 parity fitness
 * test to assert every recording scope is a canonical registry module id (the
 * defect this guards against: a scope no consumer ever reads → silent no-op undo).
 */
export function listModuleCommandScopes(): string[] {
  return [...ports.keys()];
}
