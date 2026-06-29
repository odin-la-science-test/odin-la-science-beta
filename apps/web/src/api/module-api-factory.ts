import { capitalize } from '@/lib/utils';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE API FACTORY — orval adapters backing the CRUD/module hook factories
//
// Every feature derives its HTTP layer from the orval-generated client (AgDR-0080).
// `orvalCrudApi` / `orvalModuleApi` wrap the generated functions into the `{ data }`
// shape `createCrudHooks` / `createModuleHooks` consume. The interfaces below are
// the surface those factories type against.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Minimal result shape the hooks read off an api method: just `{ data }`.
 * The `orvalCrudApi` / `orvalModuleApi` adapters produce it by wrapping each
 * generated function's `Promise<T>` (the OLS fetch mutator already unwraps the
 * body), so the api surface is typed as `ApiResult` rather than a raw HTTP response.
 */
export interface ApiResult<T> {
  data: T;
}

/**
 * Base API interface — all modules get these
 */
export interface ModuleApiBase<T, TSearchParams> {
  getAll: (params?: TSearchParams) => Promise<ApiResult<T[]>>;
  getById: (id: number) => Promise<ApiResult<T>>;
  search: (query: string) => Promise<ApiResult<T[]>>;
}

/**
 * Identification endpoints (science modules). Both endpoints return a list:
 * an API code can match several organisms, and a profile is ranked by score.
 */
export interface ModuleApiIdentification<T, TProfile> {
  identifyByApiCode: (code: string) => Promise<ApiResult<T[]>>;
  identifyByProfile: (profile: TProfile) => Promise<ApiResult<T[]>>;
}

/**
 * CRUD endpoints (contacts, notes, etc.)
 */
export interface ModuleApiCrud<T, TCreate, TUpdate> {
  create: (data: TCreate) => Promise<ApiResult<T>>;
  update: (id: number, data: TUpdate) => Promise<ApiResult<T>>;
  delete: (id: number) => Promise<ApiResult<void>>;
}

/**
 * Optional CRUD extensions
 */
export interface ModuleApiRestore<T> {
  restore: (id: number) => Promise<ApiResult<T>>;
}

export interface ModuleApiBatchDelete {
  batchDelete: (ids: number[]) => Promise<ApiResult<void>>;
}

/**
 * Full module API for science/browse modules
 */
export type ModuleApi<T, TSearchParams, TProfile> = ModuleApiBase<T, TSearchParams> &
  ModuleApiIdentification<T, TProfile>;

/**
 * Full CRUD module API (base + crud + optional extensions)
 */
export type CrudModuleApi<T, TCreate, TUpdate> = ModuleApiBase<T, Record<string, unknown>> &
  ModuleApiCrud<T, TCreate, TUpdate> &
  ModuleApiRestore<T> &
  ModuleApiBatchDelete &
  Record<string, (...args: never[]) => Promise<ApiResult<unknown>>>;

// ═══════════════════════════════════════════════════════════════════════════
// ORVAL ADAPTER (AgDR-0080) — back createCrudHooks with the generated client
//
// orval-generated functions return the response body directly (the OLS mutator
// unwraps `res.data`), whereas createCrudHooks reads `.data` off each method.
// This adapter wraps each generated fn's `Promise<T>` into the `ApiResult<T>`
// (`{ data }`) shape the factory expects and assembles a CrudModuleApi — so a
// feature derives its HTTP layer (URLs + request/response types) from the
// truthful contract while keeping the tested OLS hook factory (optimistic
// updates, activity log, event bus, history refresh). Replaces createCrudApi
// per-feature; createCrudApi is removed once every feature is migrated.
// ═══════════════════════════════════════════════════════════════════════════

export interface OrvalCrudFns<T, TCreate, TUpdate> {
  getAll: () => Promise<T[]>;
  getById: (id: number) => Promise<T>;
  search: (query: string) => Promise<T[]>;
  /** POST /{base} — omit when creation is polymorphic (e.g. type-specific endpoints). */
  create?: (data: TCreate) => Promise<T>;
  /** PUT /{base}/{id} — omit when the contract exposes no uniform update. */
  update?: (id: number, data: TUpdate) => Promise<T>;
  delete: (id: number) => Promise<void>;
  /** PATCH /{id}/restore — only when the contract exposes it. */
  restore?: (id: number) => Promise<T>;
  /** DELETE /batch — only when the contract exposes it. */
  batchDelete?: (ids: number[]) => Promise<void>;
  /** Toggle endpoints keyed by field, e.g. `{ favorite }` → `toggleFavorite`. */
  toggles?: Record<string, (id: number) => Promise<T>>;
}

export function orvalCrudApi<T, TCreate, TUpdate>(
  fns: OrvalCrudFns<T, TCreate, TUpdate>,
): CrudModuleApi<T, TCreate, TUpdate> {
  const methods: Record<string, (...args: never[]) => Promise<ApiResult<unknown>>> = {
    getAll: () => fns.getAll().then((data) => ({ data })),
    getById: (id: number) => fns.getById(id).then((data) => ({ data })),
    search: (query: string) => fns.search(query).then((data) => ({ data })),
    delete: (id: number) => fns.delete(id).then((data) => ({ data })),
  };

  if (fns.create) {
    const create = fns.create;
    methods.create = (data: TCreate) => create(data).then((d) => ({ data: d }));
  }

  if (fns.update) {
    const update = fns.update;
    methods.update = (id: number, data: TUpdate) => update(id, data).then((d) => ({ data: d }));
  }

  if (fns.restore) {
    const restore = fns.restore;
    methods.restore = (id: number) => restore(id).then((data) => ({ data }));
  }

  if (fns.batchDelete) {
    const batchDelete = fns.batchDelete;
    methods.batchDelete = (ids: number[]) => batchDelete(ids).then((data) => ({ data }));
  }

  for (const [field, fn] of Object.entries(fns.toggles ?? {})) {
    const name = `toggle${capitalize(field)}`;
    methods[name] = (id: number) => fn(id).then((data) => ({ data }));
  }

  return methods as CrudModuleApi<T, TCreate, TUpdate>;
}

// ─── Browse/identify modules (bacteriology, mycology) ───

export interface OrvalModuleFns<T, TSearchParams, TProfile> {
  getAll: (params?: TSearchParams) => Promise<T[]>;
  getById: (id: number) => Promise<T>;
  search: (query: string) => Promise<T[]>;
  identifyByApiCode: (code: string) => Promise<T[]>;
  identifyByProfile: (profile: TProfile) => Promise<T[]>;
}

/**
 * `orvalModuleApi` is to the science/browse modules what `orvalCrudApi` is to the
 * CRUD ones: it wraps the orval-generated functions into the `{ data }`-shaped
 * `ModuleApi` surface that `createModuleHooks` consumes, so a browse module
 * derives its HTTP layer from the truthful contract while keeping the tested
 * hook factory. Replaces `createModuleApi` per-feature.
 */
export function orvalModuleApi<T, TSearchParams, TProfile>(
  fns: OrvalModuleFns<T, TSearchParams, TProfile>,
): ModuleApi<T, TSearchParams, TProfile> {
  return {
    getAll: (params?: TSearchParams) => fns.getAll(params).then((data) => ({ data })),
    getById: (id: number) => fns.getById(id).then((data) => ({ data })),
    search: (query: string) => fns.search(query).then((data) => ({ data })),
    identifyByApiCode: (code: string) => fns.identifyByApiCode(code).then((data) => ({ data })),
    identifyByProfile: (profile: TProfile) =>
      fns.identifyByProfile(profile).then((data) => ({ data })),
  };
}
