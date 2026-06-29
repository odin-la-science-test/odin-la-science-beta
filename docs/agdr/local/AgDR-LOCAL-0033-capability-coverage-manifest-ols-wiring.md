---
id: AgDR-LOCAL-0033
timestamp: 2026-06-06T17:00:00Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/gen-capability-coverage-manifest.ts
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-capability-coverage-manifest.ts
governs:
  - scripts/fitness/gen-capability-coverage-manifest.ts
  - scripts/fitness/run-capability-coverage-manifest.ts
  - docs/qa/capability-coverage-manifest.json
---

# OLS wiring of the capability-coverage manifest (AgDR-0228 instantiation)

> In the context of adopting AgDR-0228 (paved) for OLS, facing the need to name *which* authority sources the manifest derives from, I decided to bind the generator + reachability gate to OLS's own module-registry, tier catalogue and OpenAPI contract, to make breadth persistent on this codebase, accepting that the parser is coupled to the local registry shape.

## Context

- AgDR-0228 (paved) owns the *convention* (a `docs/qa/capability-coverage-manifest.json` derived from authority sources, a reachability double-enumeration gate, verifiers that write the `N`) but leaves the parser to the consumer, because the registry shape is consumer-local.
- OLS's authority sources are local decisions: the frontend module-registry ([AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)), the platform/surface taxonomy ([AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)), the access tiers ([AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)), the module-kind taxonomy ([AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)).

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A. Bind the generator/gate to OLS's concrete sources (this AgDR)** | Real `T` derived from the live registry + contract; reachability gate operates on the actual `features/*` tree | Parser coupled to the local `ModuleDefinition` shape — a registry refactor touches the generator |
| B. Generic parser vendored from the paved road | No local code | Impossible — the paved repo has no `apps/web` registry; the shape is local (AgDR-LOCAL-0004) |

## Decision

Chosen: **A**, because the parser must read OLS's actual `ModuleDefinition` (static-parsed: `moduleKey`/`platform`/`kind`/`category`/`route` + the presence of the shell contribution surfaces) and the `module-catalogue.ts` tier keysets, then cross-check `apps/web/src/features/*/definition.ts` (filesystem authority) against `module-registry/index.ts` (runtime authority). Concrete bindings:

- **Generator** `scripts/fitness/gen-capability-coverage-manifest.ts` → `docs/qa/capability-coverage-manifest.json`. Sources: `apps/web/src/features/*/definition.ts`, `apps/api/src/modules/module-access/module-catalogue.ts`, `apps/api/docs/openapi.json`. First run: **36 modules, 115 surface cells, 520 endpoints → T = 671**.
- **Reachability gate** `scripts/fitness/run-capability-coverage-manifest.ts`: feature dirs vs `index.ts` imports + `registry.register()` calls (HARD/blocking); controllers vs OpenAPI paths (advisory). Proven to catch an unwired probe feature (negative-tested).

## Consequences

- Both scripts are OLS Tier-2 fitness functions, run under `pnpm fitness:check` / `just fitness`; the manifest is committed so `git diff` is the coverage diff.
- The reachability HARD check complements the existing `run-modulekey-catalogue-sync` registry↔catalogue parity check — this one guards *registration*, that one guards *catalogue membership*.
- A `ModuleDefinition` shape change (new contribution surface) requires updating `SURFACE_KEYS` in the generator — the single coupling point, documented in-file.
- The verifier skills' ledger-write step (AgDR-0228, paved) consumes this manifest once mirrored.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-06-06
**Alignment:** N/A

**Justification:** A consumer-local instantiation of the internal paved decision AgDR-0228; it adopts an in-repo decision rather than an external vendor spec, so per the AgDR-0005 precedent it carries no external baseline. The authoritative grounding (29119-4 coverage formula, NIST combinatorial, Delm reachability) lives in AgDR-0228.

## Artifacts

- AgDR-0228 (paved methodology this instantiates) — `docs/agdr/AgDR-0228-capability-coverage-manifest-and-ledger.md`
- ISO/IEC/IEEE 29119-4 coverage measurement: <https://standards.ieee.org/ieee/29119-4/7500/>
- NIST SP 800-142 — Practical Combinatorial Testing: <https://nvlpubs.nist.gov/nistpubs/legacy/sp/nistspecialpublication800-142.pdf>
- Delm — out-of-band reachability for hidden-entrance discovery (ACM TOSEM 2024): <https://dl.acm.org/doi/10.1145/3664810>