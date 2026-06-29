---
id: AgDR-0197
timestamp: 2026-05-24T14:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-24
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/undo-redo-and-history-command-log-capability.md
---

# Undo/redo & history as a layered command-log capability (session replay + opt-in client persistence + deferred server snapshots)

> In the context of a Zustand/TanStack-Query SPA needing undo/redo plus a browsable history, facing that replay-undo is safe only in-session while durable history needs snapshots, I decided one command-log foundation with three opt-in persistence tiers and per-user scope, to get a pushed undo/redo now and git-like history later, accepting snapshot-based durable restore and no real-time collaboration at v1.

## Context

- Apps need two things from one underlying log: quick undo/redo (correct the last action) AND a browsable history (see and jump across multiple actions).
- Operation-replay undo (re-issuing an inverse mutation) is correct in-session but unsafe to persist: concurrent edits, deletions, and schema drift make a stale inverse fail or corrupt data.
- Durable, cross-session history is a different model — snapshots/versions where "restore = write a known state" — overlapping the audit trail (AgDR-0136) but distinct from it (audit = immutable who-did-what, not user-undoable).
- Constraint: paved-road client state = Zustand (AgDR-0050), server cache = TanStack Query (AgDR-0049); no new runtime dependency wanted for v1.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Layered command-log (chosen)** — Command stack (session) + opt-in IndexedDB + deferred server snapshots | One foundation, three surfaces; progressive (light→pushed); 0 new dependency; git-like-ready without rework | Two persistence semantics (replay vs snapshot) must be kept distinct |
| Pure session in-memory only | Simplest; matches the strict industry default | History/panel lost on reload — no "persistent" surface at all |
| Event Sourcing as the app architecture | Complete history + audit by construction | Whole-app rewrite; replay-stale on a CRUD+REST app; overkill for a UI capability |
| Memento snapshots only (no command stack) | Simple durable restore | Heavy memory per fine-grained action; loses the cheap per-action inverse undo |
| CRDT / OT now (Yjs, Automerge) | Real collaborative undo | Major architecture shift; tombstone/metadata growth; unneeded for non-concurrent CRUD |
| Persist operation-replay undo to the server | "Durable undo" sounds simple | The staleness-corruption trap — rejected as the durable mechanism |
| Do nothing / rip the scaffolding out | Least code | Abandons a wanted capability; leaves dead code |

## Decision

Chosen: **layered command-log capability**, because it delivers a "pushed" undo/redo (panel + multi-step jump) now from one foundation the frontend already has client-side, and the deferred snapshot tier becomes the git-like history without reworking the session engine. 0 innovation tokens (Zustand / IndexedDB / Postgres already adopted).

### 1. Foundation — Command pattern (one log)

Each user action records a reversible command `{ id, label, icon, scope, timestamp, descriptor: { previousData, newData, apply(), revert() } }`. The undo/redo stack and the history panel both read this one log.

### 2. Surfaces (from the one foundation)

- **Ctrl+Z / Ctrl+Y** → walk the tail of the log.
- **History panel** → browse entries; **multi-step jump** (apply/revert N commands to reach a target entry).

### 3. Persistence tiers (opt-in, stacking — NOT alternatives to pick from)

- **A — session, in-memory (baseline, always).** Zustand store; cleared on reload. Industry default (Yjs `UndoManager`, Google Docs, Figma all reset undo on reopen).
- **B — client-persisted (IndexedDB), opt-in.** The visible history + recent undo survive a page reload, per user/device, with no server. **Replay guard**: a persisted command may be re-applied only if the target entity's current server state still matches its `newData`; otherwise the entry stays visible but view-only.
- **C — server snapshots (deferred, "git-like").** Durable, cross-device, browsable/restorable named versions, stored as **snapshots/diffs (Memento)** — restore writes a known state, never replays a stale inverse. This is where reproducibility / ELN / audit value lives.

### 4. Replay-vs-snapshot rule (load-bearing)

Operation-replay (inverse mutation) = **session / recent only**. Anything durable across sessions or devices = **snapshots**. Never persist-and-blind-replay an old inverse.

### 5. Per-user undo scope

A user undoes their own actions, not others' (Yjs `UndoManager` model) — the foundation for the deferred collaborative tier.

### 6. Coordination with neighbours (referenced, not modified)

- **AgDR-0050 Zustand** — the in-memory command stack store.
- **AgDR-0049 TanStack Query** — invalidate/refetch affected queries after each apply/revert.
- **AgDR-0136 audit-logs-immutable** — the compliance trail (append-only who-did-what, NOT user-undoable); distinct concept. An undo emits a NEW forward action; it never erases an audit record.
- **AgDR-0096 realtime / AgDR-0078 idempotency** — relevant when tier C / collaboration land.

### 7. Trip wires (deferred — each its own future AgDR)

- Real-time collaborative concurrent editing → CRDT (Yjs) or OT, per-user selective undo, tombstone-growth caps (Automerge's 100-op precedent).
- Tier C server snapshots → version model, retention, restore UX, ELN / 21 CFR Part 11 audit-trail alignment.

## Consequences

- One mental model and one data structure; the git-like ambition is an extension, not a rewrite.
- Two persistence semantics (replay vs snapshot) must be kept distinct in code and docs — enforced by the verification checklist.
- v1 undo/redo is bounded (session + optional client persistence); cross-device and collaboration are explicitly deferred.
- Anti-patterns forbidden: persisting operation-replay undo to the server as the durable mechanism; a single global undo stack across users; conflating the audit log (AgDR-0136) with the undo log; unbounded persisted history.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Patterns/standards examined and rejected as "doesn't fit alone at this granularity" before synthesising:

- **GoF Command pattern** (<https://refactoring.guru/design-patterns/command>) — models the reversible-action stack (session undo) but says nothing about durable history, the panel UX, persistence, or collaboration scope.
- **GoF Memento pattern** (<https://refactoring.guru/design-patterns/memento>) — models durable state snapshots (tier C restore) but not the cheap per-action inverse, multi-step jump, or the session stack.
- **Event Sourcing** (<https://martinfowler.com/eaaDev/EventSourcing.html>) — a whole-application architecture (event log as source of truth, rebuild by replay); too invasive for a CRUD+REST app and replay-stale; only the "log of changes" vocabulary is borrowed.
- **CRDT / Operational Transformation** (<https://github.com/yjs/yjs>) — solve concurrent collaborative undo (per-user selective undo, tombstones); unneeded for non-concurrent CRUD at v1 and a major architecture shift; deferred, with the per-user undo scope borrowed from Yjs `UndoManager`.

Verdict: no single pattern covers an application-level undo/redo + browsable history capability; the synthesis is Command (session engine) + Memento (durable snapshots) + per-user scope (Yjs UndoManager) + Event-Sourcing "change-log" vocabulary, with the explicit replay-vs-snapshot boundary as the paved-road-specific rule.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-24
**Alignment:** N/A
**Justification:** No single authoritative vendor or standards-body baseline governs an application-level undo/redo + history capability. It is synthesised from the GoF Command and Memento patterns, Fowler's Event Sourcing, and the Yjs `UndoManager` model (all enumerated in Standard search evidence). The load-bearing paved-road rule — operation-replay for session undo versus snapshots for durable history — is a synthesis grounded in the cited collaborative-editing literature, not a published specification.

## Artifacts

- Related AgDRs: [AgDR-0050](AgDR-0050-zustand-as-client-state-library.md) (Zustand), [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query), [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) (audit logs), [AgDR-0096](AgDR-0096-socketio-sse-as-realtime-stack.md) (realtime), [AgDR-0078](AgDR-0078-idempotency-key-header-opt-in-on-side-effecting-posts-postgres-backed.md) (idempotency)
- Verification checklist: [fragments/checklists/undo-redo-and-history-command-log-capability.md](../../fragments/checklists/undo-redo-and-history-command-log-capability.md)

External sources:

- [Refactoring.Guru — Command pattern](https://refactoring.guru/design-patterns/command)
- [Refactoring.Guru — Memento pattern](https://refactoring.guru/design-patterns/memento)
- [Martin Fowler — Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)
- [Yjs — shared data types + UndoManager](https://github.com/yjs/yjs)
- [Zenika — Command/undo variations (Compensation / Replay / Memento)](https://blog.zenika.com/2014/12/15/pattern-command-undo-variations-compensation-replay-memento2/)
- [CKEditor — Revision History with real-time collaboration](https://ckeditor.com/blog/revision-history-now-available-with-real-time-collaboration-in-ckeditor-5/)
- [Ink & Switch — Upwelling (real-time collaboration + version control)](https://www.inkandswitch.com/upwelling/)
- [arXiv — Undo and Redo Support for Replicated Registers](https://arxiv.org/pdf/2404.11308)
- [systemdr — CRDTs vs Operational Transformation (Google Docs)](https://systemdr.systemdrd.com/p/crdts-vs-operational-transformation)
