import type { ApiError } from './errors';
import { type MutatorConfig, requestFromConfig } from './http';

// Custom mutator for orval-generated clients (AgDR-0080 + AgDR-0052). orval's
// `httpClient: 'axios'` codegen calls the mutator with a single config object
// (`{ url, method, data, params, headers, signal }`) plus an optional per-request
// `options` override, and expects the UNWRAPPED body `T` back. OLS fulfils it with
// native `fetch` via the shared client (`requestFromConfig`) — NO axios dependency —
// so every generated call inherits the interceptors: httpOnly auth cookies,
// single-flight 401 refresh-and-retry, transient network/5xx retry, ApiError transform.
export const orvalMutator = <T>(
  config: MutatorConfig,
  options?: Partial<MutatorConfig>,
): Promise<T> => requestFromConfig<T>({ ...config, ...options });

// Errors surface as ApiError (thrown by the fetch client), so the generated hooks'
// error type is ApiError rather than a raw fetch error. orval parameterises ErrorType
// with the per-operation error body; OLS flattens every error to ApiError, so
// `Extract<E, never>` (always `never`) keeps the type param "used" for tsc without
// widening the result beyond ApiError.
export type ErrorType<E> = ApiError | Extract<E, never>;
export type BodyType<B> = B;
