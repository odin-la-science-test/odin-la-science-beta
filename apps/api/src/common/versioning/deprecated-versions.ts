/**
 * API-version deprecation registry (AgDR-0077).
 *
 * Source of truth for which URI API versions (`/api/vN/...`) are deprecated and
 * therefore must emit the RFC 9745 `Deprecation` + RFC 8594 `Sunset` headers.
 * The {@link DeprecationHeadersInterceptor} reads this map; adding an entry is the
 * ONLY change needed to put a version into its deprecation window.
 *
 * Policy (AgDR-0077):
 *  - When v(N+1) reaches GA, v(N) enters the deprecation phase and gets an entry here.
 *  - A deprecated version MUST be supported for 24 months minimum after v(N+1) GA,
 *    i.e. `sunset` MUST be >= `deprecatedSince + 24 months`.
 *  - Per RFC 9745, `sunset` MUST NOT be earlier than `deprecatedSince`.
 *  - After the sunset date, v(N) endpoints should return `410 Gone` (separate concern,
 *    wired when the first sunset is actually scheduled).
 *
 * v1 is the current version and is intentionally ABSENT (not deprecated).
 */
export interface VersionDeprecation {
  /** When the version entered the deprecation phase (the v(N+1) GA date). */
  readonly deprecatedSince: Date;
  /**
   * When the version is removed. Per AgDR-0077 this is >= deprecatedSince + 24
   * months and, per RFC 9745, MUST NOT be earlier than `deprecatedSince`.
   */
  readonly sunset: Date;
  /** Migration guide — emitted as `Link: <url>; rel="deprecation"`. */
  readonly deprecationDocsUrl: string;
  /** Optional sunset notice — emitted as `Link: <url>; rel="sunset"`. */
  readonly sunsetDocsUrl?: string;
}

/**
 * Deprecated API versions keyed by major version segment (e.g. `'1'`, `'2'`),
 * matching the `vN` segment of `/api/vN/...`.
 *
 * Empty by design: v1 is current. To deprecate v1 once v2 ships, add e.g.:
 *
 * ```ts
 * ['1', {
 *   deprecatedSince: new Date('2027-01-01T00:00:00Z'),
 *   sunset: new Date('2029-01-01T00:00:00Z'), // >= +24 months (AgDR-0077)
 *   deprecationDocsUrl: 'https://docs.ols.example/api/v1/migrate-to-v2',
 *   sunsetDocsUrl: 'https://docs.ols.example/api/v1/sunset-notice',
 * }],
 * ```
 */
export const DEPRECATED_VERSIONS: ReadonlyMap<string, VersionDeprecation> = new Map<
  string,
  VersionDeprecation
>([
  // (none — v1 is the current, non-deprecated version)
]);
