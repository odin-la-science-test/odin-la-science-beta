---
id: AgDR-0240
timestamp: 2026-06-16T09:00:00Z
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
user_validated_date: 2026-06-16
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/codegen/gen-editable-field-map.ts
  - subject: code
    mechanism: linter
    invocation: automated
    tool: tsc
---

# Codegen-derived default editable-field map from the OpenAPI contract

> In the context of contract-first in-view editing, facing per-module editable-field maps hand-authored against the API and prone to drift, I decided to codegen-derive each module's default editable map (scalar PATCH-able fields → input kind + enum values) from the committed OpenAPI contract — relations excluded, per-field opt-out — reusing AgDR-0228, accepting enum labels stay i18n. Two-way door.

## Context

- Consumers wire in-view editing by **declaring** which fields are editable (the routed grid-first model of [AgDR-0202](AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md)). Done by hand per module, this set **drifts from the API contract** (a typo or a non-PATCH-able column becomes a silent no-op) and re-types information the contract already carries (field type → input kind, enum members).
- The contract is **runtime-readable**: with an orval `react-query`-only client ([AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) the TS `Update*Dto` interfaces are **erased at runtime**, but the committed `openapi.json` carries `type` / `format` / `enum` / `maxLength` per property — so the JSON, not the erased TS, is the manifest source.
- The paved road already blesses **deriving a build-time manifest from a runtime source-of-truth** ([AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md)) — this is the same technique applied to editability, so **0 new innovation tokens**.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — Codegen the DEFAULT editable map from `openapi.json` (scalars only, relations excluded), module narrows/overrides + per-field opt-out (chosen)** | Single source of truth = the contract; no drift (a removed/renamed PATCH field fails the codegen/`tsc`); zero hand-retyping of kind/enums; reuses the AgDR-0228 technique | Enum **labels** not in the contract → stay i18n; codegen step to maintain; a module wanting fewer fields must opt out |
| B — Keep hand-authoring per module (status quo) | Nothing to build; maximal per-module control | Drifts from the contract; retypes kind/enums; doesn't scale past a one-field whitelist |
| C — Reflect the DTOs at runtime | No codegen step | Impossible: orval `react-query`-only erases the TS DTOs at runtime (AgDR-0080); structural constraints survive only in `openapi.json` |
| D — Derive ALL PATCH-able fields (incl. relations) automatically | Maximal coverage, zero opt-in | Over-exposes FK / relation / object columns as editable; fights the safe default; relations need pickers the grid can't render |

## Decision

Chosen: **Option A**, because the OpenAPI contract is the authoritative, runtime-readable source of *which fields are PATCH-able and of what type*, and deriving the default from it (rather than re-declaring it) removes the drift class while the AgDR-0228 precedent makes the technique boring. Scope of the derive:

1. **Source:** the committed `openapi.json` Update/PATCH schemas (per property: `type`, `format`, `enum`).
2. **Kind mapping:** `string`→text, `string`+`format: date-time`→date, `number`/`integer`→number, `boolean`→checkbox, `string[]`→tags, `enum`→select(values).
3. **Safe default — scalars only:** derive scalar PATCH-able fields; **exclude FK / relation / object / array-of-object columns by default** (they need pickers, not inline inputs, and auto-exposing them is the over-exposure failure of Option D).
4. **Per-field opt-out:** a consumer may mark any derived field `readOnly` (predicate) or `exclude` — preserving record-state gates (e.g. an immutable/signed record) and panel-only fields.
5. **Not derivable, stays declared:** enum **labels** (i18n, no contract source) and any human-facing copy.

## Consequences

- A consumer's default editable map is generated, not hand-written; the generator runs in the codegen step and a removed/renamed/non-PATCH-able field surfaces as a codegen or `tsc` error, not a silent runtime no-op.
- The conservative scalar-only default keeps the editable surface safe by construction; widening to a relation field is an explicit, reviewed opt-in, never automatic.
- Enum labels + record-state `readOnly` gates remain consumer-declared (the contract cannot carry them) — the derive seeds, it does not replace, the declaration layer.
- **Reversible (two-way door):** a consumer can hand-author or fully override the map per module; removing the codegen falls back to Option B with no data migration.
- **Consumer mapping:** the OLS application of this kernel (paths, the `defineEditable` wiring, the ELN/non-DRAFT gate, i18n labels) is recorded in [AgDR-LOCAL-0021](local/AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) §3a, which cites this AgDR.

## Baseline & Deviations

**Baseline:** [OpenAPI Specification 3.1 — Schema Object (`type`/`format`/`enum`)](https://spec.openapis.org/oas/v3.1.0#schema-object) + [AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md) (codegen-derived manifest from a runtime source of truth) — **Accessed:** 2026-06-16
**Archived:** https://web.archive.org/web/20260101000000/https://spec.openapis.org/oas/v3.1.0
**SourceTier:** standards-body
**Alignment:** Full

**Verified aspects:**

- **Contract as source of truth:** the OpenAPI Schema Object carries `type`/`format`/`enum` per property — sufficient to derive input kind + enum values; this is the documented purpose of the schema object.
- **Technique already paved:** AgDR-0228 derives a build-time manifest from a runtime source of truth with 0 innovation tokens; this reuses it verbatim for editability, so no new pattern is introduced.
- **Runtime-erasure constraint:** orval `react-query`-only (AgDR-0080) erases the TS DTOs at runtime, so the derive reads the JSON contract, not reflected TS — consistent with the baseline (the contract, not the generated client, is the manifest source).

## Artifacts

- [OpenAPI Specification 3.1 — Schema Object](https://spec.openapis.org/oas/v3.1.0#schema-object) — `standards-body` — the `type`/`format`/`enum` the derive reads
- [JSON Schema — type-specific keywords](https://json-schema.org/understanding-json-schema/reference/type) — `standards-body` — the type system OpenAPI schemas use
- [orval — generated output](https://orval.dev/) — `vendor-docs` — why the TS client is erased at runtime, so the JSON contract is the manifest source
- Related: [AgDR-0228](AgDR-0228-capability-coverage-manifest-and-ledger.md), [AgDR-0202](AgDR-0202-inline-editing-auto-save-on-blur-direct-manipulation.md), [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md), [AgDR-LOCAL-0021](local/AgDR-LOCAL-0021-collection-system-capability-on-module-definition.md) (the OLS mapping)
