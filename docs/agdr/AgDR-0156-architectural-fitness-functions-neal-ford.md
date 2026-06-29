---
id: AgDR-0156
timestamp: 2026-05-29T10:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-05-29
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Architectural Fitness Functions — Neal Ford framework + per-decision verifications list (subject × mechanism × invocation)

> In the context of a paved-road needing fitness-function discipline, where decisions often need several verifications spanning template integrity, code and deployed state, I decided to adopt Neal Ford's framework with a per-AgDR verifications list classified by subject, mechanism and invocation, to achieve multi-faceted mechanical coverage including deployed-conformance, accepting a one-time frontmatter migration.

## Context

- Ford's framework has been the paved-road's mechanical-verification umbrella since this AgDR's original adoption. Its first shape classified each AgDR by a single linear `tier:` (1 mechanical → 2 linter/scanner → 3 PR-review → 4 process-only), each tier carrying exactly one typed `verification_*` artefact.
- Two limits surfaced in practice and motivated this rewrite-over:
  1. **One verification per AgDR.** A decision such as "the cache is Valkey" could pin its paved-road template by hash **or** carry a deployed-state check — not both. Ford is explicit that an architectural characteristic is protected by *many* fitness functions, not one.
  2. **No deployed-state subject.** The former §2a scope-ratchet deferred consumer / round-trip verification *"until the CLI lands and round-trip verification becomes possible"*. The consequence was concrete: a host running `redis` while the AgDR mandated Valkey, an object store left on the archived MinIO while the AgDR mandated SeaweedFS, a backup script drifted between repo and VPS — all **mechanically invisible**, because nothing compared *declared* to *deployed*.
- Ford classifies fitness functions on **independent descriptive axes** — *atomic/holistic, triggered/continual, static/dynamic, **automated/manual**, temporal, intentional, domain-specific* (Building Evolutionary Architectures, ch. 2) — not on a single ranked scale. The former `tier:` was, in effect, Ford's automated/manual axis plus a mechanism hint, collapsed into one ordered field — which is what forced "exactly one per AgDR".

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Per-decision `verifications:` list classified by Ford's axes (chosen)** | Faithful to Ford ("many fitness functions per characteristic"); one decision can assert template integrity AND deployed state AND code at once; adds the deployed-state subject that closes the divergence-blindness; migration is a mechanical codemod | One-time frontmatter migration of 137+ AgDRs + hook + template update |
| Keep the linear single `tier:` (status quo) | Nothing to change | Cannot express multi-verification or deployed-state — the exact gap that let deployed divergences through |
| Demolish tiers, classify only by raw Ford axes | Also faithful to Ford | Discards the automation-expectation signal `tier` encoded, for no added coverage, at the same migration cost — strictly worse |
| Policy-as-Code umbrella (OPA / Conftest) for deployed checks | Declarative policy engine | Rego DSL (see "Policy-as-Code deferred"); declared-vs-deployed equality needs no second policy language — a `script` mechanism suffices |
| Bespoke verification framework | Custom fit | Re-invents Ford; loses the shared vocabulary |

## Decision

Adopt **Neal Ford's Architectural Fitness Functions framework** (Ford / Parsons / Kua, *Building Evolutionary Architectures*, O'Reilly 2017, 2nd ed 2023) as the canonical mechanical-verification umbrella, expressed as a **per-AgDR `verifications:` list** — one or more fitness functions per decision, each classified by Ford's axes through three closed vocabularies and carrying its mechanism's artefact — **because** (1) Ford holds a characteristic is protected by *many* fitness functions, so verification is a list, not a single slot; (2) a list lets one decision verify template integrity **and** deployed state **and** code simultaneously; (3) it introduces the deployed-state subject that closes the divergence-blindness (redis-vs-Valkey, MinIO-vs-SeaweedFS, repo-vs-VPS drift); (4) it preserves the automation-expectation signal the former `tier` encoded — now the explicit `invocation` axis; (5) migration is a mechanical codemod. ThoughtWorks Tech Radar Adopt since 2017; 0 innovation tokens.

### 1. The `verifications:` list model

Each AgDR declares a `verifications:` list. Each entry is one fitness function: a `subject` (what is asserted), a `mechanism` (how), an `invocation` (automated/manual), plus the mechanism's artefact fields.

```yaml
verifications:
  - subject: template # the paved-road artefact must not drift
    mechanism: hash-pin
    config: templates/monorepo-base/tsconfig.json
    sha256: d914464df21627e76201c8d2a7f66f13893e101d52069e2f287c8d5b1e84f38a
  - subject: deployment # what is actually deployed must equal what is declared
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { service: cache, image: 'valkey/valkey:8' }
```

Several entries = several fitness functions (Ford). A decision with nothing mechanically or humanly verifiable declares `verifications: []` **explicitly** (an empty list is a deliberate statement; an absent key is a hook failure — see §5). `invocation` defaults to `automated` when omitted for the mechanical mechanisms and to `manual` for `checklist`/`runbook`.

### 2. Closed vocabularies (enums) — grounded in Ford

| Field | Allowed values | Meaning / grounding |
|---|---|---|
| `subject` | `template`, `code`, `deployment`, `runtime`, `process` | *What* is asserted. `template` = paved-road artefact integrity (the former Tier-1 hash-pin). `code` / `deployment` / `runtime` = consumer round-trip (declared-vs-actual). `process` = calendar / runbook discipline. |
| `mechanism` | `hash-pin`, `script`, `linter`, `test`, `metric`, `monitor`, `checklist`, `runbook` | *How*. Grounded in Ford's named mechanisms ("unit testing, metrics, monitors, and so on") plus the corpus's existing tools (ESLint, Trivy, dependency-cruiser, Prometheus…). |
| `invocation` | `automated`, `manual` | Ford's **automated-vs-manual axis verbatim**. `manual` is a first-class value, *not* a lesser tier — Ford: "fitness functions should be automated when possible, but manual tests are valuable as well" (legal requirements, manual QA). |

**Bespoke values are forbidden and mechanically rejected.** The former anti-pattern "no bespoke fitness-function vocabulary" becomes a BLOCKING hook check (§5).

### 3. Per-mechanism required artefact fields (shape)

| `mechanism` | Required fields | Notes |
|---|---|---|
| `hash-pin` | `config:` (+ `sha256:` when `config:` is under `templates/**`) | the former Tier-1 / R30 mechanism, now per-entry |
| `script` | `script:` (+ `expect:` for `subject: deployment`/`runtime`) | executable returning 0/1, wired into `run-all.ts` |
| `linter` / `test` / `metric` / `monitor` | `script:` **or** `tool:` (named verifier from §7) | pattern/metric/observability checks over code or runtime |
| `checklist` | `checklist:` | fragment aggregated into the PR template (AgDR-0155) |
| `runbook` | `runbook:` | fragment + audit-log follow-through (AgDR-0178) |

### 4. Deployed-state conformance (the new subject)

A `subject: deployment` (or `runtime`) entry with `mechanism: script` compares **declared vs actual** and fails CI on divergence. Two layers:

1. **Layer 2 — repo (default).** The script reads the deploy artefacts (`docker-compose*.yml`, manifests) and asserts the declared image/config equals `expect:`. Pure file check, runs in CI, **no environment access, no secret**. This alone catches redis-vs-Valkey / MinIO-vs-SeaweedFS.
2. **Layer 3 — live (opt-in).** The script reaches the running environment (e.g. `docker ps` over SSH) to catch **repo↔deployment drift** (the backup-script case). Needs environment access; declared opt-in per AgDR.

This **lifts the former §2a scope-ratchet**: consumer round-trip verification is now in scope, served by the `script` mechanism wired into `run-all.ts` — *not* by Policy-as-Code (a declared-vs-actual equality needs no Rego DSL; see "Policy-as-Code deferred"). A shared helper factors the compose / running-image reading; each deploy AgDR points its `deployment` entry at it (the same pattern by which one shared linter serves many AgDRs).

### 5. Conformance-hook rules (generalises the former R20 / R30)

The hook validates, **BLOCKING**:

- every `verifications[].subject | mechanism | invocation` is a member of its enum (§2) — a bespoke value FAILs;
- the mechanism's required fields (§3) are present — e.g. `hash-pin` without `sha256:` (under `templates/**`) FAILs; `script` deployment entry without `expect:` FAILs;
- a `hash-pin` `config:` under `templates/**` has a matching SHA-256 (the former R30, retained, now per-entry, with the same "manual update, never auto-fixed" rule so drift surfaces rather than being normalised);
- an AgDR with **no `verifications:` key at all** FAILs (it must be explicit; `verifications: []` is the way to say "nothing verifiable" — the former R20 WARN, upgraded to BLOCK).

Tier-3/4 follow-through ([AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md)) now keys off `mechanism ∈ {checklist, runbook}` instead of `tier ∈ {3, 4}`; the audit-log + Prometheus staleness machinery is unchanged.

### 6. Migration / rollout (staged — implementation follows this decision)

1. **This AgDR** records the model (the decision validated 2026-05-29).
2. **[AgDR-0001](AgDR-0001-adopt-extended-agdr.md) §5** frontmatter spec is updated: the `verifications:` list replaces the single `tier:` + typed `verification_*` fields.
3. **The conformance hook** is updated to validate the new schema, and **accepts the legacy `tier:` shape during the transition window** so the corpus never goes red mid-migration.
4. **A codemod** converted the 137+ legacy AgDRs to one-entry lists: `tier 1 → {subject: template|code, mechanism: hash-pin, automated}`, `tier 2 → {mechanism: script|linter, automated}`, `tier 3 → {mechanism: checklist, manual}`, `tier 4 → {mechanism: runbook, manual}`. **This AgDR's own frontmatter migrated in that same commit** — its frontmatter above now carries the canonical `verifications:` list, not the legacy `tier:` key.
5. Legacy `tier:` acceptance is removed from the hook once the corpus is fully converted.

### 7. Verifier → AgDRs coverage mapping (inventory)

The existing tool→AgDR inventory is retained as the migration source-of-truth (the "Tier" column maps to the new `{mechanism, invocation}` per §6). A new `deployment`-subject row is added for the deploy AgDRs (0083 postgres, 0087/0088 backups, 0090 SeaweedFS, 0091 Valkey, 0174 LiteLLM, …), each carrying a `script` entry per §4.

| Verifier | Former tier | Maps to `{mechanism, invocation}` | AgDRs covered |
|---|---|---|---|
| `tsc --noEmit` | 1 | `{script, automated}` | 0019 |
| `package.json` content-check + lockfile consistency | 1 | `{script, automated}` | 0003, 0007, 0009, 0050, 0103, 0104, 0108, 0110, 0114, 0115, 0119, 0136 |
| Conformance hook (R1-R19) | 1+2 | `{script, automated}` | meta — verifies all AgDRs |
| ESLint + plugins (AgDR-0025) | 2 | `{linter, automated}` | 0010, 0011, 0019, 0050, 0094, 0120, 0121, 0136 |
| sonarjs duplicate detection (AgDR-0027) | 2 | `{linter, automated}` | 0083, 0136 |
| Prettier (AgDR-0026) | 2 | `{linter, automated}` | 0011 |
| `@axe-core/playwright` + `jest-axe` (AgDR-0118) | 2 | `{test, automated}` | 0124, 0050 |
| Lighthouse CI (AgDR-0142) | 2 | `{metric, automated}` | 0016, 0124, 0132 |
| `web-vitals` RUM (AgDR-0130) | 2 | `{monitor, automated}` | 0132 |
| `size-limit` (AgDR-0030) | 2 | `{metric, automated}` | 0132 |
| k6 thresholds (AgDR-0143/0132) | 2 | `{test, automated}` | 0081, 0132 |
| Trivy (AgDR-0140) | 2 | `{linter, automated}` | 0069, 0125, 0131, 0133 |
| Semgrep CE (AgDR-0138) | 2 | `{linter, automated}` | 0067, 0125 |
| TruffleHog (AgDR-0139) | 2 | `{linter, automated}` | 0068, 0125 |
| Docker Bench Security / Lynis (AgDR-0132) | 2 | `{script, automated}` | 0131 |
| `commitlint` (AgDR-0014) | 2 | `{linter, automated}` | 0061 |
| Renovate (AgDR-0110) | 2 | `{monitor, automated}` | 0066, 0133 |
| `cosign verify` + build-provenance attest (AgDR-0134) | 2 | `{script, automated}` | 0133 |
| Schemathesis / Nuclei / OWASP ZAP (AgDR-0120) | 2 | `{test, automated}` | 0073, 0125 |
| OpenSSF Scorecard (AgDR-0134) | 2 | `{metric, automated}` | 0133 |
| Pino structured JSON (AgDR-0128) | 2 | `{monitor, automated}` | 0056, 0036, 0128 |
| `dependency-cruiser` (AgDR-0023) | 2 | `{linter, automated}` | 0094, 0100 |
| Vitest / Jest+SWC coverage threshold (AgDR-0111/0113/0135) | 2 | `{test, automated}` | 0135, 0070, 0012 |
| Stryker mutation (AgDR-0121) | 2 | `{test, automated}` | 0075, 0135 |
| **deployed-image / config check (`run-all.ts`, AgDR-0156 §4)** | **— (new)** | **`{script, automated}`, `subject: deployment`** | **0083, 0087, 0088, 0090, 0091, 0174** |
| **Vale (AgDR-0211)** | **— (new)** | **`{linter, automated}`** | **0090, 0091 (deployed-tech naming in docs), 0002 (English canonical)** |
| PR-Agent (AgDR-0175) | 3 | `{checklist, manual}` | meta — 0136/0137 candidates |
| PR review checklist (AgDR-0155) | 3 | `{checklist, manual}` | 0094, 0125, 0129, 0136 |
| Annual pentest (AgDR-0131) | 4 | `{runbook, manual}` | 0125 |
| Quarterly screen reader smoke (AgDR-0141) | 4 | `{runbook, manual}` | 0124 |
| Annual DR GameDay / Monthly restore drill (AgDR-0153) | 4 | `{runbook, manual}` | 0130 |
| Quarterly capacity review (AgDR-0130) | 4 | `{runbook, manual}` | 0132 |

### 7b. Verification catalogue (auto-derived)

Mechanism → AgDRs index, **regenerated** from every AgDR's `verifications:` block by `scripts/fitness/gen-verification-catalogue.ts` (CI fails if stale, per [AgDR-0200](AgDR-0200-lychee-and-codegen-with-markers-cross-file-markdown-consistency.md) codegen-with-markers). This is the **authoring reference**: an agent writing a new AgDR sees here every available mechanism + the existing verifiers to reuse — no hand-maintained list to drift.

<!-- BEGIN_VERIF_CATALOGUE -->
<!-- prettier-ignore-start -->
_Auto-derived by `scripts/fitness/gen-verification-catalogue.ts` — do not edit by hand. 223 AgDR(s) carry verifications, 0 declare `[]`._

**By mechanism** (existing verifiers to reuse):

| mechanism | count | AgDRs |
|---|---|---|
| `hash-pin` | 169 | AgDR-0001, AgDR-0002, AgDR-0003, AgDR-0004, AgDR-0005, AgDR-0006, AgDR-0007, AgDR-0008, AgDR-0009, AgDR-0011, AgDR-0012, AgDR-0013, AgDR-0014, AgDR-0017, AgDR-0018, AgDR-0019, AgDR-0020, AgDR-0021, AgDR-0023, AgDR-0024, AgDR-0025, AgDR-0026, AgDR-0027, AgDR-0028, AgDR-0029, AgDR-0030, AgDR-0032, AgDR-0033, AgDR-0034, AgDR-0035, AgDR-0036, AgDR-0037, AgDR-0038, AgDR-0039, AgDR-0040, AgDR-0041, AgDR-0042, AgDR-0043, AgDR-0044, AgDR-0045, AgDR-0046, AgDR-0047, AgDR-0048, AgDR-0049, AgDR-0050, AgDR-0051, AgDR-0052, AgDR-0053, AgDR-0054, AgDR-0055, AgDR-0056, AgDR-0057, AgDR-0058, AgDR-0059, AgDR-0060, AgDR-0061, AgDR-0062, AgDR-0063, AgDR-0064, AgDR-0065, AgDR-0066, AgDR-0067, AgDR-0069, AgDR-0070, AgDR-0071, AgDR-0072, AgDR-0073, AgDR-0074, AgDR-0077, AgDR-0078, AgDR-0079, AgDR-0080, AgDR-0081, AgDR-0082, AgDR-0083, AgDR-0084, AgDR-0087, AgDR-0088, AgDR-0089, AgDR-0090, AgDR-0091, AgDR-0093, AgDR-0094, AgDR-0095, AgDR-0096, AgDR-0097, AgDR-0099, AgDR-0100, AgDR-0101, AgDR-0102, AgDR-0103, AgDR-0104, AgDR-0106, AgDR-0107, AgDR-0108, AgDR-0110, AgDR-0111, AgDR-0112, AgDR-0113, AgDR-0114, AgDR-0115, AgDR-0117, AgDR-0118, AgDR-0119, AgDR-0120, AgDR-0121, AgDR-0122, AgDR-0123, AgDR-0124, AgDR-0125, AgDR-0126, AgDR-0127, AgDR-0128, AgDR-0129, AgDR-0130, AgDR-0131, AgDR-0132, AgDR-0133, AgDR-0134, AgDR-0135, AgDR-0136, AgDR-0137, AgDR-0138, AgDR-0139, AgDR-0140, AgDR-0141, AgDR-0142, AgDR-0144, AgDR-0145, AgDR-0146, AgDR-0147, AgDR-0148, AgDR-0149, AgDR-0151, AgDR-0156, AgDR-0158, AgDR-0159, AgDR-0160, AgDR-0161, AgDR-0162, AgDR-0163, AgDR-0164, AgDR-0165, AgDR-0166, AgDR-0167, AgDR-0169, AgDR-0170, AgDR-0172, AgDR-0174, AgDR-0175, AgDR-0176, AgDR-0177, AgDR-0178, AgDR-0179, AgDR-0180, AgDR-0181, AgDR-0183, AgDR-0184, AgDR-0185, AgDR-0186, AgDR-0187, AgDR-0188, AgDR-0191, AgDR-0193, AgDR-0194, AgDR-0195, AgDR-0209, AgDR-0210, AgDR-0215 |
| `script` | 75 | AgDR-0012, AgDR-0014, AgDR-0017, AgDR-0022, AgDR-0023, AgDR-0025, AgDR-0026, AgDR-0027, AgDR-0028, AgDR-0029, AgDR-0030, AgDR-0032, AgDR-0033, AgDR-0034, AgDR-0036, AgDR-0037, AgDR-0046, AgDR-0062, AgDR-0067, AgDR-0080, AgDR-0083, AgDR-0085, AgDR-0090, AgDR-0091, AgDR-0100, AgDR-0103, AgDR-0105, AgDR-0106, AgDR-0110, AgDR-0111, AgDR-0112, AgDR-0113, AgDR-0115, AgDR-0117, AgDR-0118, AgDR-0119, AgDR-0120, AgDR-0121, AgDR-0122, AgDR-0123, AgDR-0124, AgDR-0125, AgDR-0126, AgDR-0127, AgDR-0128, AgDR-0129, AgDR-0130, AgDR-0132, AgDR-0134, AgDR-0135, AgDR-0138, AgDR-0139, AgDR-0140, AgDR-0141, AgDR-0142, AgDR-0143, AgDR-0148, AgDR-0149, AgDR-0159, AgDR-0162, AgDR-0164, AgDR-0165, AgDR-0166, AgDR-0167, AgDR-0169, AgDR-0170, AgDR-0174, AgDR-0181, AgDR-0182, AgDR-0190, AgDR-0191, AgDR-0199, AgDR-0200, AgDR-0215, AgDR-0221 |
| `linter` | 1 | AgDR-0211 |
| `test` | 0 | — |
| `metric` | 0 | — |
| `monitor` | 0 | — |
| `checklist` | 28 | AgDR-0010, AgDR-0068, AgDR-0075, AgDR-0076, AgDR-0092, AgDR-0154, AgDR-0155, AgDR-0192, AgDR-0196, AgDR-0197, AgDR-0198, AgDR-0201, AgDR-0202, AgDR-0203, AgDR-0204, AgDR-0205, AgDR-0206, AgDR-0207, AgDR-0208, AgDR-0212, AgDR-0213, AgDR-0216, AgDR-0217, AgDR-0218, AgDR-0219, AgDR-0220, AgDR-0222, AgDR-0223 |
| `runbook` | 19 | AgDR-0015, AgDR-0016, AgDR-0022, AgDR-0031, AgDR-0086, AgDR-0098, AgDR-0105, AgDR-0109, AgDR-0116, AgDR-0150, AgDR-0152, AgDR-0153, AgDR-0157, AgDR-0168, AgDR-0171, AgDR-0173, AgDR-0182, AgDR-0189, AgDR-0214 |

**By subject:**

| subject | count | AgDRs |
|---|---|---|
| `template` | 148 | AgDR-0008, AgDR-0009, AgDR-0012, AgDR-0013, AgDR-0014, AgDR-0017, AgDR-0018, AgDR-0019, AgDR-0020, AgDR-0021, AgDR-0023, AgDR-0024, AgDR-0025, AgDR-0026, AgDR-0027, AgDR-0028, AgDR-0029, AgDR-0030, AgDR-0032, AgDR-0033, AgDR-0035, AgDR-0036, AgDR-0037, AgDR-0038, AgDR-0039, AgDR-0040, AgDR-0041, AgDR-0042, AgDR-0043, AgDR-0045, AgDR-0046, AgDR-0047, AgDR-0048, AgDR-0049, AgDR-0050, AgDR-0051, AgDR-0052, AgDR-0053, AgDR-0054, AgDR-0055, AgDR-0056, AgDR-0057, AgDR-0058, AgDR-0059, AgDR-0060, AgDR-0061, AgDR-0062, AgDR-0063, AgDR-0064, AgDR-0066, AgDR-0067, AgDR-0069, AgDR-0070, AgDR-0071, AgDR-0072, AgDR-0073, AgDR-0074, AgDR-0077, AgDR-0078, AgDR-0079, AgDR-0080, AgDR-0083, AgDR-0084, AgDR-0087, AgDR-0088, AgDR-0089, AgDR-0090, AgDR-0091, AgDR-0093, AgDR-0094, AgDR-0095, AgDR-0096, AgDR-0097, AgDR-0099, AgDR-0100, AgDR-0101, AgDR-0102, AgDR-0103, AgDR-0104, AgDR-0106, AgDR-0107, AgDR-0108, AgDR-0110, AgDR-0111, AgDR-0113, AgDR-0114, AgDR-0115, AgDR-0117, AgDR-0118, AgDR-0119, AgDR-0120, AgDR-0121, AgDR-0122, AgDR-0123, AgDR-0124, AgDR-0125, AgDR-0126, AgDR-0127, AgDR-0128, AgDR-0129, AgDR-0130, AgDR-0131, AgDR-0132, AgDR-0133, AgDR-0134, AgDR-0135, AgDR-0136, AgDR-0137, AgDR-0138, AgDR-0139, AgDR-0140, AgDR-0141, AgDR-0142, AgDR-0146, AgDR-0147, AgDR-0148, AgDR-0149, AgDR-0151, AgDR-0158, AgDR-0159, AgDR-0160, AgDR-0161, AgDR-0162, AgDR-0163, AgDR-0164, AgDR-0165, AgDR-0166, AgDR-0167, AgDR-0169, AgDR-0170, AgDR-0172, AgDR-0174, AgDR-0175, AgDR-0179, AgDR-0180, AgDR-0181, AgDR-0183, AgDR-0184, AgDR-0185, AgDR-0186, AgDR-0187, AgDR-0188, AgDR-0191, AgDR-0193, AgDR-0194, AgDR-0195, AgDR-0209, AgDR-0210 |
| `code` | 109 | AgDR-0001, AgDR-0002, AgDR-0003, AgDR-0004, AgDR-0005, AgDR-0006, AgDR-0007, AgDR-0010, AgDR-0011, AgDR-0014, AgDR-0017, AgDR-0023, AgDR-0025, AgDR-0026, AgDR-0027, AgDR-0028, AgDR-0029, AgDR-0030, AgDR-0032, AgDR-0033, AgDR-0034, AgDR-0036, AgDR-0037, AgDR-0044, AgDR-0046, AgDR-0062, AgDR-0065, AgDR-0067, AgDR-0068, AgDR-0075, AgDR-0076, AgDR-0080, AgDR-0081, AgDR-0082, AgDR-0085, AgDR-0092, AgDR-0100, AgDR-0103, AgDR-0105, AgDR-0106, AgDR-0110, AgDR-0111, AgDR-0112, AgDR-0113, AgDR-0115, AgDR-0117, AgDR-0118, AgDR-0119, AgDR-0120, AgDR-0121, AgDR-0122, AgDR-0128, AgDR-0129, AgDR-0130, AgDR-0132, AgDR-0134, AgDR-0135, AgDR-0138, AgDR-0139, AgDR-0140, AgDR-0141, AgDR-0142, AgDR-0143, AgDR-0144, AgDR-0145, AgDR-0154, AgDR-0155, AgDR-0156, AgDR-0159, AgDR-0162, AgDR-0164, AgDR-0165, AgDR-0166, AgDR-0167, AgDR-0169, AgDR-0170, AgDR-0174, AgDR-0176, AgDR-0177, AgDR-0178, AgDR-0181, AgDR-0182, AgDR-0190, AgDR-0191, AgDR-0192, AgDR-0196, AgDR-0197, AgDR-0198, AgDR-0199, AgDR-0200, AgDR-0201, AgDR-0202, AgDR-0203, AgDR-0204, AgDR-0205, AgDR-0206, AgDR-0207, AgDR-0208, AgDR-0211, AgDR-0212, AgDR-0213, AgDR-0215, AgDR-0216, AgDR-0217, AgDR-0218, AgDR-0220, AgDR-0221, AgDR-0222, AgDR-0223 |
| `deployment` | 16 | AgDR-0012, AgDR-0022, AgDR-0083, AgDR-0090, AgDR-0091, AgDR-0119, AgDR-0123, AgDR-0124, AgDR-0125, AgDR-0126, AgDR-0127, AgDR-0148, AgDR-0149, AgDR-0170, AgDR-0174, AgDR-0219 |
| `runtime` | 0 | — |
| `process` | 19 | AgDR-0015, AgDR-0016, AgDR-0022, AgDR-0031, AgDR-0086, AgDR-0098, AgDR-0105, AgDR-0109, AgDR-0116, AgDR-0150, AgDR-0152, AgDR-0153, AgDR-0157, AgDR-0168, AgDR-0171, AgDR-0173, AgDR-0182, AgDR-0189, AgDR-0214 |
<!-- prettier-ignore-end -->
<!-- END_VERIF_CATALOGUE -->

### 8. Locally-runnable fitness command

```json
// package.json
{
  "scripts": {
    "fitness": "tsx scripts/fitness/run-all.ts",
    "fitness:check": "tsx scripts/fitness/run-all.ts --check"
  }
}
```

`scripts/fitness/run-all.ts` orchestrates the `automated` entries (including the `subject: deployment` checks of §4) and emits a per-AgDR pass/fail report consumed by Grafana (per AgDR-0124).

### 9. Policy-as-Code (OPA / Conftest) — deferred (unchanged)

- **Policy-as-Code (OPA / Conftest) — REJECTED for current scope** (resolved 2026-05-09 via investigation cycle): Trivy `config` (per AgDR-0140) covers HCL + Dockerfile misconfig, Hadolint + actionlint + zizmor (per AgDR-0028) cover Dockerfile + GHA, Caddy ships `caddy validate` natively — OPA + Conftest would re-implement ~90% of coverage at the cost of the Rego DSL (criticized learning curve, a 2nd policy DSL beyond TS/Python). The new deployed-state subject (§4) does **not** reopen this: a declared-vs-actual equality is a `script` check, not a policy program. REOPEN criteria unchanged: (a) Kubernetes adopted → OPA Gatekeeper becomes natural, (b) >10 org-specific config rules exceeding Hadolint/Trivy/zizmor expressivity. See [AgDR-0028](AgDR-0028-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.md) §1.

### 10. Trip wires

- **ArchUnit-equivalent for TypeScript** if `dependency-cruiser` insufficient.
- **OPA Gatekeeper** on Kubernetes adoption (cluster-side admission fitness) — natural reopen path for the OPA family.
- **OPA + Conftest umbrella** if (a) K8s adopted OR (b) ≥10 org-specific custom config rules (per AgDR-0028 reopen criteria).
- **Reopen if Ford 3rd edition** publishes materially new categories.
- **Decisions with `verifications: []`** are explicitly fine — not every decision is mechanically or humanly verifiable; that is a feature, not a bug, per Ford.

## Consequences

### Cost

Framework + all referenced tools = **€0/mo** (open source). Migration effort = one codemod pass over the corpus + one helper script for the deployed-image check.

### Anti-patterns explicitly forbidden

- An AgDR with **no `verifications:` key** (must be explicit; `[]` to opt out) — hook BLOCK.
- **Single verification where several apply** — e.g. a deploy AgDR pinning only its template and never asserting its deployed image: the divergence-blindness this rewrite closes.
- **Bespoke fitness-function vocabulary** — non-enum `subject`/`mechanism`/`invocation` — hook BLOCK (was advisory, now mechanical).
- **Treating `invocation: manual` as a lesser tier** — manual fitness functions are first-class (Ford).
- **"Verification by reading the AgDR"** (informal compliance check; defeats the purpose).
- **Local-fitness-command absent** (developers cannot self-check before push).

### Tier-3/4 follow-through

The mechanical *proof-of-follow-through* for `manual` entries (PR-template aggregation, per-runbook audit-log file, Prometheus `runbook_last_execution_timestamp` staleness metric, P3 alert) is unchanged and captured in [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md) — now keyed off `mechanism ∈ {checklist, runbook}`.

### Token budget

McKinley innovation tokens spent: **0**. Ford's framework is ThoughtWorks Adopt-tier since 2017, 2nd ed 2023.

## Baseline & Deviations

**Baseline:** [Neal Ford / Rebecca Parsons / Patrick Kua — Building Evolutionary Architectures (O'Reilly 2017, 2nd ed 2023)](https://www.oreilly.com/library/view/building-evolutionary-architectures/9781492097532/) + [ThoughtWorks Tech Radar — Architectural Fitness Functions (Adopt)](https://www.thoughtworks.com/radar/techniques/architectural-fitness-function) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20251216111931/https://www.oreilly.com/library/view/building-evolutionary-architectures/9781492097532/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Fitness-function classification | Ford classifies on independent axes: atomic/holistic, triggered/continual, static/dynamic, automated/manual, temporal | Express each AgDR's verification as a **list** of entries, each classified by `subject` × `mechanism` × `invocation` (invocation = Ford's automated/manual axis verbatim) | Ford gives the axes but no frontmatter convention; the list operationalises "many fitness functions per characteristic" and replaces the former single linear `tier:` that allowed only one |
| Per-AgDR verification linkage | Ford recommends fitness functions live alongside ADRs; no specific frontmatter convention | `verifications:` list MANDATORY (explicit `[]` to opt out); conformance hook BLOCKs missing key, bespoke vocabulary, and missing per-mechanism fields | Operationalises the "ADR + fitness function" joint pattern mechanically; prevents verifier-AgDR drift |
| Deployed-state verification | Ford treats static fitness functions as build/deploy-time checks; no declared-vs-deployed convention | `subject: deployment`/`runtime` + `mechanism: script` compares declared config to the deploy artefact (Layer 2) and optionally the running environment (Layer 3) | The former scope-ratchet left deployed divergences invisible (redis-vs-Valkey); a `script` equality check closes it without a policy DSL |
| Coverage tracking | Ford recommends measuring results; no specific dashboard | Grafana "AgDR fitness coverage" dashboard (AgDR-0124): passing / failing / no-verifier counts | Makes evolutionary-architecture health visible at corpus level |
| Manual fitness functions | Ford: automate when possible, manual valuable | `invocation: manual` is first-class (not a lesser tier); follow-through enforced mechanically (AgDR-0178) | Some decisions are judgment (Rule of Three) or calendar-paced (annual DR drill); excluding them would hide governance load |
| Policy-as-Code | Conftest/OPA recommended in adjacent ThoughtWorks blips | REJECTED for current scope; specialised linters cover ~90%; deployed-conformance served by `script`, not Rego | Rego DSL learning curve not justified without K8s |

## Artifacts

- This AgDR (framework adoption + the `verifications:` list model + enums + hook rules + migration plan + coverage inventory)
- Local fitness command: `package.json` `fitness:check` + `scripts/fitness/run-all.ts`
- Companion refinements: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) (frontmatter `verifications:` spec), [AgDR-0067](AgDR-0067-nestjs-flat-feature-modules-with-service-layer-pattern.md) (dep-cruiser / module boundaries), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana dashboard), [AgDR-0155](AgDR-0155-pull-request-review-process-google-eng-microsoft-playbook.md) (PR checklist generation), [AgDR-0178](AgDR-0178-tier-3-4-fitness-function-follow-through-audit-log-prometheus.md) (manual-entry follow-through)
- Cross-references: ALL AgDRs with `automated` entries via the coverage inventory §7

External sources:

- [Neal Ford / Rebecca Parsons / Patrick Kua — *Building Evolutionary Architectures* O'Reilly 2017, 2nd ed 2023](https://www.oreilly.com/library/view/building-evolutionary-architectures/9781492097532/)
- [Building Evolutionary Architectures — ch. 2 "Fitness Functions" (categories: atomic/holistic, triggered/continual, static/dynamic, automated/manual, temporal, intentional, domain-specific)](https://www.oreilly.com/library/view/building-evolutionary-architectures/9781491986356/ch02.html)
- [ThoughtWorks Tech Radar — Architectural Fitness Functions (Adopt)](https://www.thoughtworks.com/radar/techniques/architectural-fitness-function)
- [ThoughtWorks — Fitness-function-driven development](https://www.thoughtworks.com/en-us/insights/articles/fitness-function-driven-development)
- [InfoQ — Fitness Functions for Your Architecture](https://www.infoq.com/articles/fitness-functions-architecture/)
- [Continuous Architecture — Fitness Functions practice](https://continuous-architecture.org/practices/fitness-functions/)
- [Conftest (OPA-based config validation, deferred adjacent piste)](https://www.conftest.dev/)
- [dependency-cruiser (TS module boundary fitness, AgDR-0067)](https://github.com/sverweij/dependency-cruiser)
