<!-- Source: AgDR-0224 -->

# Module-KIND taxonomy + shell-surface placement — conformance checklist (AgDR-0224)

Tier-3 manual-review checklist. For any shell surface ("module"), confirm it carries a KIND and is treated per its kind. KIND is set by the deletion test: _delete every other module — what remains?_

## KIND is encoded and orthogonal

- [ ] The surface manifest carries an explicit `kind` (`product` | `system-shell` | `cross-cutting` | `shared-service`), or a primary kind + capability flags for a dual role (e.g. a product that also provides an SPI).
- [ ] `kind` is kept ORTHOGONAL to `platform` (which hub) and to the layout choice (content shape) — it is not derived from a UI `category` label or the file shape.

## Per-kind treatment

- [ ] **PRODUCT** (owns a domain): registered module; **the only kind in the access-tier gating catalogue**; reached via primary navigation; bespoke brand icon on hub/marketing surfaces only; referenced by registry accessors, never a hardcoded id.
- [ ] **SYSTEM-SHELL** (aggregates others / plumbing): **not** in the gating catalogue; lives in the utility area (separate, always-visible global cluster — NN/g) + the shell's cross-mode persistent regions, **never a mode-specific rail**; generic icon glyph; a FEED layout for streams or sections for config; the shell reaches it via a **role accessor** (`getXProvider()`), never `getById('<literal>')`.
- [ ] **CROSS-CUTTING** (overlays others' entities by `(entityType, entityId)`): one uniform overlay shape; primary affordance = a per-entity action bar (attach) **plus** a dedicated aggregate view ("all my X"); not gated; generic glyph.
- [ ] **SHARED-SERVICE** (consumed via an SPI/port): invoked inside consumer surfaces (e.g. attach picker); optional thin admin view; never a gated hub product.

## Guardrails

- [ ] **Core never names a module:** no string-literal `getById('<literal>')` / `getRoutePath('<literal>')` in core/shell code — a lint rule enforces it; system surfaces are reached by role accessor.
- [ ] **FEED layout** exists as a first-class view in the open view catalogue; aggregator streams use it, not a record-set collection.
- [ ] **One identifier per concern:** registry-correlation key, access-gating key, AI-egress/allow-list membership, and cross-cutting `entityType` vocabulary are separate identifiers, not one overloaded string.
