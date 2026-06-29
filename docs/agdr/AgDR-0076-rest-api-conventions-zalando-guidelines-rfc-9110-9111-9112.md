---
id: AgDR-0076
timestamp: 2026-05-08T11:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/rest-api-conventions-zalando-guidelines-rfc-9110-9111-9112.md
---

# REST API conventions — Zalando RESTful API Guidelines + RFC 9110/9111/9112 as canonical reference (umbrella)

> In the context of a NestJS REST API paved-road needing API design conventions, where Zalando RESTful API Guidelines + RFC 9110/9111/9112 are REST conventions, I decided Zalando + RFC 9110/9111/9112 as the REST API conventions baseline, to achieve standards-compliant API design with industry-recognized patterns, accepting Zalando's opinions vs internal alternatives.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Zalando + RFC 9110/9111/9112** | Most comprehensive public; B2B-suited; RFCs normative; 0 tokens | Documentation discipline required |
| Google AIPs | Canonical resource-oriented | gRPC-first; less REST-natural |
| Microsoft REST API Guidelines | Strong filter syntax (OData) | Microsoft Graph-shaped; less comprehensive than Zalando |
| JSON:API spec | Strict envelope | Forces `{data, included,...}` everywhere; complexity for internal APIs |
| HAL | HATEOAS standard | Niche; low adoption |
| Bespoke best-practices | Custom fit | Re-invents what Zalando already publishes; team drift |

## Decision

Adopt **Zalando RESTful API Guidelines** as primary REST API style umbrella, anchored to **RFC 9110/9111/9112** for HTTP semantics, **because** Zalando is the most-comprehensive public B2B REST style guide (~200 numbered rules, MIT, used at Zalando across 1000+ APIs), envelope-flexible (unlike JSON:API), naturally REST-first (unlike Google AIPs which are gRPC-first), and aligned with our existing AgDRs on versioning (0077), idempotency (0078), and Problem Details (0079) — adopting it consolidates 4 currently scattered REST decisions under one named reference rather than re-deriving conventions in every endpoint review. 0 tokens.

### 1. Naming

- **JSON properties**: camelCase (Zalando #118)
- **URI path segments**: kebab-case (Zalando #129)
- **Resources**: plural nouns (Zalando #134)
- **Path parameters**: lowercase (`/users/{id}`)
- **Query parameters**: camelCase (`?sortBy=name`)

### 2. Collection response envelope (JSON:API-style `{data, meta, links}`)

The list envelope follows the **JSON:API** convention — `data` for the item array, `meta` for pagination counts, `links` for navigation — as the most widely-adopted published standard for collection responses. Zalando is intentionally envelope-flexible (its own examples use `items` + `_links` and it does not mandate a wrapper shape beyond "MUST return a JSON object, not a top-level array"); we anchor HTTP semantics to the RFCs and the broader conventions (naming, status codes, filtering) to Zalando, but adopt the JSON:API envelope here rather than Zalando's `items`/`_links` because `{data, meta, links}` is the more ubiquitous, boring default. (We do **not** adopt full JSON:API — no mandatory `included`/`type`/`relationships`.)

```json
{
 "data": [ /* items */ ],
 "meta": { "totalElements": 42, "page": 1, "size": 20, "totalPages": 3 },
 "links": { "self": "...", "next": "...", "prev": "..." }
}
```

Cursor pagination preferred (Zalando #229) for large datasets:

```json
{
 "data": [ /* items */ ],
 "links": { "next": "?cursor=eyJpZCI6MTAwfQ" }
}
```

### 3. HTTP status code catalog (RFC 9110)

| Status | Use |
|---|---|
| 200 | Success with body |
| 201 | Resource created (include `Location` header) |
| 202 | Accepted (async, see AgDR-0078) |
| 204 | No content |
| 400 | Client error (syntax / validation) |
| 401 | Unauthenticated |
| 403 | Authenticated but forbidden (AgDR-0135) |
| 404 | Not found |
| 405 | Method not allowed (`Allow` header MANDATORY per RFC 9110 §15.5.6) |
| 409 | Conflict (incl. idempotency clash AgDR-0078) |
| 410 | Gone (past Sunset AgDR-0077) |
| 412 | Precondition failed (ETag mismatch) |
| 415 | Unsupported media type |
| 422 | Unprocessable entity (semantic validation) |
| 429 | Too many requests (`Retry-After` MANDATORY) |
| 500 | Server error |
| 503 | Service unavailable (`Retry-After` MANDATORY) |

Errors use Problem Details (RFC 9457) per **U4 Error Taxonomy** (AgDR-0079).

### 4. HTTP caching headers (RFC 9111)

- Every GET response MUST include `Cache-Control` directive
- ETag for resource validation
- `Last-Modified` where applicable
- Per AgDR-0092 (selective caching pattern)

### 5. Filter / sort / sparse fieldsets (Zalando)

- Filter: `?filter[field]=value` (Zalando #169)
- Sort: `?sort=field,-other` (Zalando #154 — descending = `-` prefix)
- Sparse fieldsets: `?fields=name,email` (Zalando #157)

### 6. Rate-limit headers (RFC 9217 draft)

```
RateLimit-Limit: 100
RateLimit-Remaining: 42
RateLimit-Reset: 60
```

Extends AgDR-0095 throttler.

### 7. Trip wires

- **GraphQL adoption**: separate AgDR; this umbrella REST-only
- **Async operation pattern (long-running)**: Microsoft AIP precedent (`Operation-Location` header); separate AgDR if pattern emerges
- **HATEOAS via HAL or JSON:API**: trip wire if hypermedia clients (mobile apps, third-party developers) drive a need
- **Reopen if Zalando archives the guide** (>12 months no update): fallback to Microsoft REST API Guidelines

## Consequences

### Cost

Zalando Guidelines / RFCs / Google AIPs / Microsoft Guide = **€0/mo** (public). Zero new vendor.

### Anti-patterns explicitly forbidden

- snake_case JSON property names (camelCase only per Zalando #118)
- Singular noun resources (`/user/{id}` instead of `/users/{id}`)
- 200 OK with `{error:...}` body (use 4xx/5xx with Problem Details per U4)
- Missing `Allow` header on 405 / `Retry-After` on 429+503 (RFC 9110 mandatory)
- Offset pagination on large datasets (use cursor; Zalando #229)
- Endpoint without OpenAPI schema entry (CI must enforce)
- GET without `Cache-Control` directive (RFC 9111 implicit caching ambiguous)
- Bespoke filter syntax (`?name_eq=foo`) instead of `?filter[name]=foo`
- Bespoke API style guide (re-invents Zalando)

### Token budget

McKinley innovation tokens spent: **0**. Zalando is the most-comprehensive public REST guide; RFCs 9110/9111/9112 are normative IETF HTTP specs.

## Baseline & Deviations

**Baseline:** [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/) + [RFC 9110 — HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110) + [RFC 9111 — HTTP Caching](https://datatracker.ietf.org/doc/html/rfc9111) + [RFC 9112 — HTTP/1.1](https://datatracker.ietf.org/doc/html/rfc9112) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512155612/https://opensource.zalando.com/restful-api-guidelines/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Naming (Zalando #118 / #129 / #134):** camelCase JSON properties, kebab-case URI segments, plural noun resources adopted as-is.
- **Collection envelope (JSON:API):** `{data, meta, links}` envelope adopted (JSON:API-style, not Zalando's own `items`/`_links` — Zalando is envelope-flexible and only mandates "no top-level array"); cursor pagination preferred over offset for large datasets per Zalando #229.
- **HTTP status semantics (RFC 9110):** explicit catalog of 200/201/202/204/400/401/403/404/405/409/410/412/415/422/429/500/503; mandatory `Allow` header on 405 (§15.5.6) and `Retry-After` on 429/503.
- **HTTP caching (RFC 9111):** `Cache-Control` directive required on every GET; ETag for validation; aligned with selective caching pattern in AgDR-0092.
- **Filter / sort / sparse fieldsets (Zalando #169 / #154 / #157):** `?filter[field]=value`, `?sort=field,-other`, `?fields=name,email` adopted verbatim.
- **Versioning + deprecation:** URI versioning + Sunset header already aligned via AgDR-0077 with Zalando's deprecation lifecycle.
- **Idempotency:** `Idempotency-Key` header already aligned via AgDR-0078 with Zalando's recommendation.
- **Rate-limit headers (RFC 9217):** `RateLimit-Limit`/`RateLimit-Remaining`/`RateLimit-Reset` adopted on top of AgDR-0095 throttler.

## Artifacts

- API style reference: this AgDR + Zalando link
- OpenAPI spec generation: `nestjs-zod` (per AgDR-0075)
- Status code catalog: section 3 of this AgDR
- Caching directive policy: AgDR-0092
- Filter/sort/sparse syntax: section 5 of this AgDR

External sources:

- [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/)
- [RFC 9110 — HTTP Semantics (June 2022)](https://datatracker.ietf.org/doc/html/rfc9110)
- [RFC 9111 — HTTP Caching (June 2022)](https://datatracker.ietf.org/doc/html/rfc9111)
- [RFC 9112 — HTTP/1.1 (June 2022)](https://datatracker.ietf.org/doc/html/rfc9112)
- [Google API Design Guide (AIPs)](https://google.aip.dev/)
- [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines)
- [RFC 9217 — RateLimit header fields (draft → RFC tracking)](https://datatracker.ietf.org/doc/html/rfc9217)
- [OpenAPI Specification 3.1](https://spec.openapis.org/oas/v3.1.0)
