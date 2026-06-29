---
name: api-test
description: Exhaustive direct HTTP testing of the project backend with dynamic endpoint discovery. Use when verifying that every backend endpoint behaves correctly under all auth/role/throttle/dedup matrices, or when /autofix needs the backend verification phase.
---

# api-test — Exhaustive direct backend HTTP testing

Direct HTTP tests against the backend. The procedure **discovers endpoints dynamically at runtime** — no hardcoded endpoint list — so newly added endpoints are picked up automatically without procedure changes.

> **Verification-skill** (AgDR-0221 · AgDR-0222): surface=backend HTTP (runtime), discovery=OpenAPI, oracle=status/contract + property/combinatorial inputs, sink → ledger (N, AgDR-0228) + paved-road-issue-from-finding.

## Project parameters (substituted at scaffold time)

```
BACKEND_URL  : http://localhost:8081        (derive at runtime — global prefix from main.ts / config)
BACKEND_REPO : apps/api
ORG          : ols
CREDENTIALS  : see apps/api/prisma/seed.ts (or project equivalent)
```

## Step 1 — Dynamic endpoint discovery

### 1a. Enumerate controllers

```bash
git -C apps/api ls-files | grep '\.controller\.ts$' | sort
```

For each controller file, read it in full and extract:

- `@Controller('prefix')` decorator → route prefix
- Each method: `@Get / @Post / @Put / @Patch / @Delete` + path + parameters
- Guards: all `@UseGuards(...)`, `@Public`, `@Roles(...)`
- Throttling: `@Throttle(...)` (per AgDR-0095 `nestjs-throttler`)
- DTOs used in `@Body()` (per AgDR-0065 `zod`)

Global prefix (typically `api/v1`) lives in `main.ts → setGlobalPrefix`. Final route = `http://localhost:8081/{controller-prefix}/{method-path}`.

### 1b. Emit inventory before any test runs

```
ENDPOINTS DISCOVERED:
  Controllers scanned    : N files
  Public endpoints       : N  (no auth guard)
  JWT-required           : N
  Guest-denied           : N
  Role-restricted        : N
  Total                  : N endpoints
```

The inventory MUST be produced before any test execution. It is the audit trail proving the procedure is exhaustive on this run.

## Step 2 — Obtain auth tokens

Identify test accounts in `/prisma/seed.ts` (or project equivalent) along with their credentials.

For each role to be tested, call the login endpoint and persist the token (Authorization header or cookie depending on project):

```bash
curl -s -X POST http://localhost:8081/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"...","password":"..."}' \
  -c /tmp/test-cookies-{role}.txt
```

If login fails → **STOP**. Report: backend unreachable, or DB not seeded. Do not proceed with the rest of the suite.

## Step 3 — Per-endpoint test protocol

For **every endpoint discovered in step 1**, run the applicable cases.

### Endpoint without auth (public)

| Test                              | Expected status |
| --------------------------------- | --------------- |
| Valid request without token       | 200 / 201       |
| Invalid body (missing fields)     | 400             |
| Throttle exceeded (if configured) | 429             |

### Endpoint with JWT required

| Test                                         | Expected status |
| -------------------------------------------- | --------------- |
| Valid request with valid token               | 200 / 201 / 204 |
| No Authorization header                      | 401             |
| Invalid token (`Bearer faketoken`)           | 401             |
| Invalid body (missing fields or wrong types) | 400             |
| Non-existent ID (`/:id` → random UUIDv4)     | 404             |

### Endpoint guest-denied

| Test                   | Expected status |
| ---------------------- | --------------- |
| With guest token       | 403             |
| With normal user token | 200 / 201 / 204 |

### Endpoint role-restricted (e.g. ADMIN)

| Test                      | Expected status |
| ------------------------- | --------------- |
| With non-admin user token | 403             |
| With admin token          | 200 / 201 / 204 |

### Cross-cutting functional cases

- **Auth — register**: email already exists → 409; invalid email → 400.
- **Auth — login**: wrong password → 401; non-existent email → 401.
- **Soft delete + restore**: create → delete → verify absent from GET / → restore → verify reappears.
- **Pagination**: GET `/paged?page=0&size=5` → verify structure `{ data, meta: { totalElements, page, size }, links }` (JSON:API envelope per AgDR-0076).
- **Search**: GET `/search?query=test` → verify array returned (may be empty, must not error).
- **Batch delete**: create 2 resources → DELETE `/batch?ids=id1,id2` → 204.
- **Export CSV**: GET `/export` with token → Content-Type `text/csv` or `application/octet-stream`.
- **SSE** (per AgDR-0096): stream endpoint → 200 + Content-Type `text/event-stream` (close after 2 s).
- **Public share routes** (if present): access without auth → 200 (not 401).

### Depth — generate adversity per endpoint (AgDR-0222)

The status/role matrices above are _breadth_; to surface real faults, exercise each endpoint's inputs:

- **Property / fuzz inputs** (beyond "missing fields"): per DTO field send boundary values, wrong types, oversized strings, unicode/emoji, null/empty, and extra undeclared fields (mass-assignment) — expect a 4xx (zod rejects), never a 500 or a silent accept.
- **Combinatorial / pairwise** over independent params (filters, flags, pagination) — NIST: most faults come from 1–2 parameter interactions, so pairwise coverage ≈ exhaustive at a fraction of the cases.
- **Metamorphic relations** as a deterministic oracle where no expected value exists: create→GET round-trips the input; PUT twice == once (idempotence); paginated union == the full list; a filtered result ⊆ the unfiltered. A broken relation is a finding even when every call returns 200.
- **Effectiveness**: this complements the committed Schemathesis contract-fuzz (AgDR-0120); treat coverage of the matrix above + the relations as the power measure.

## Step 4 — Parallel execution

Group endpoints by functional domain (auth, users, business modules, communication, system, etc.). Spawn one parallel worker per group via the Task tool with `subagent_type: explore` (built-in) — this matches **[AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1 (research/audit-parallelisable)**. Each worker runs its group's tests, collects results, and returns a standard report.

If the project has defined a custom subagent with `pattern: research-parallel`, prefer it over `explore` (project-specific tuning).

## Step 5 — Report

```
BACKEND_URL TESTED   : <url>
ENDPOINTS DISCOVERED : N
ENDPOINTS TESTED     : N  (must equal — 0 skip tolerated unless documented)
CASES TESTED TOTAL   : N

PER-ENDPOINT RESULTS:
  ✅ PASS  POST /auth/login     — 4/4 cases
  ❌ FAIL  GET  /notebooks      — 3/4 cases → <detail>
  ⚠️  SKIP  DELETE /org/:id     — documented reason

FINDINGS:
  [FAIL] Title — endpoint — case — observed vs expected — reproducible curl

GLOBAL STATUS: OK / KO
```

## Step 6 — Issue creation (delegated)

For each FAIL in step 5, build a finding object and invoke the **[paved-road-issue-from-finding](../paved-road-issue-from-finding/SKILL.md)** skill. Do not inline the forge CLI commands — the shared skill owns the dedup, label taxonomy, and critical-path handling.

Finding object per FAIL:

```
title       : [API-FAIL] <METHOD /path> — <short case description>
severity    : critique (auth / guards bypassable) | majeur (functional break) | mineur (edge case)
repo        : ols/
labels      : [api-test, bug, <severity>]
critical_path: true if endpoint under /src/auth/** or src/common/guards/**
body        : | observed vs expected + reproducible curl
```

## References

- Controllers : `/src/**/*.controller.ts`
- DTOs : `/src/**/*.dto.ts` (per [AgDR-0065](../../../docs/agdr/AgDR-0065-zod-as-validation-library.md))
- Guards : `/src/common/guards/`
- Throttler : per [AgDR-0095](../../../docs/agdr/AgDR-0095-nestjs-throttler-as-app-rate-limiting.md)
- Credentials : `/prisma/seed.ts`
- SSE : per [AgDR-0096](../../../docs/agdr/AgDR-0096-socketio-sse-as-realtime-stack.md)
- Parallelism : per [AgDR-0167](../../../docs/agdr/AgDR-0167-single-agent-default-with-bounded-sub-agent-delegation.md) pattern #1
