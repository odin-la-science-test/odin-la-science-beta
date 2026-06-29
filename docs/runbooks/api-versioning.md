---
title: 'API versioning'
description: 'URI-based API versioning + deprecation policy, per AgDR-0077.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0077']
---

# API versioning

The API uses URI-based versioning (AgDR-0077), enabled from day 1 in
`apps/api/src/main.ts`:

```ts
app.setGlobalPrefix('api');
app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
```

→ routes are served at `/api/v1/<path>`.

## Adding a new version

- Annotate the new controller/route with `@Version('2')`; `v1` keeps serving until sunset.
- Breaking changes go in a **new version**, never an in-place mutation of `v1`.

## Deprecation policy

Per AgDR-0077, a deprecated version is supported **24 months** and announced via
`Deprecation` + `Sunset` RFC headers. The `DeprecationHeadersInterceptor`
(`apps/api/src/common/versioning/deprecation-headers.interceptor.ts`, registered
globally in `app.module.ts`) emits these headers for any response of a deprecated
version. It is driven by the `DEPRECATED_VERSIONS` map in
`apps/api/src/common/versioning/deprecated-versions.ts`, which is **empty** today
(v1 is current, not deprecated).

### Marking a version deprecated

When v(N+1) reaches GA, add one entry to `DEPRECATED_VERSIONS`, keyed by the major
version segment (e.g. `'1'`):

```ts
['1', {
  deprecatedSince: new Date('2027-01-01T00:00:00Z'), // = v2 GA date
  sunset:          new Date('2029-01-01T00:00:00Z'), // >= +24 months (AgDR-0077)
  deprecationDocsUrl: 'https://docs.ols.example/api/v1/migrate-to-v2',
  sunsetDocsUrl:      'https://docs.ols.example/api/v1/sunset-notice',
}],
```

This is the only change required: every `/api/v1/...` response then carries
`Deprecation: @<unix>`, `Sunset: <HTTP-date>`, and `Link: …; rel="deprecation"`.
Constraints (enforced by policy, per RFC 9745 / AgDR-0077): `sunset` MUST NOT be
earlier than `deprecatedSince`, and MUST be at least 24 months after it. After the
sunset date, the version should return `410 Gone` (wire that separately when the
first sunset is actually scheduled).
