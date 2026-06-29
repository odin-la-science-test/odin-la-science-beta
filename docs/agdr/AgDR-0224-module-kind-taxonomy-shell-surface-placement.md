---
id: AgDR-0224
timestamp: 2026-06-05T15:19:54Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: meta-policy
user_validated_date: 2026-06-05
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/module-kind-taxonomy-shell-surface-placement.md
---

# Module-KIND taxonomy + per-kind shell-surface placement — PRODUCT / SYSTEM-SHELL / CROSS-CUTTING / SHARED-SERVICE, set by the CQRS deletion test, orthogonal to platform and layout

> In the context of a module shell that flattens every surface into one undifferentiated "module", facing mis-gating and "core-names-a-module" coupling, I decided a first-class KIND axis (product / system-shell / cross-cutting / shared-service, by the CQRS deletion test) orthogonal to platform and layout, with per-kind gating, placement, icon and layout rules, accepting per-surface classification discipline.

## Context

- A module-registry shell (the IDE-extension-point pattern: registry + manifest + per-feature folder) makes every surface look like one kind of thing — a "module" with a route, a hub card, an access-tier entry. But surfaces are NOT all the same kind: a user-facing **product** that owns a domain (chat owns conversations, inventory owns items) is fundamentally different from **notifications** (which owns nothing — it aggregates every other module's events), from **annotations** (which overlay other modules' entities), and from **file-storage** (a capability other modules consume).
- When KIND is not an explicit axis, the registry conflates them: aggregators get shipped as gated hub products, the core hard-codes their ids to reach them, and overlays are modelled three incompatible ways. The single missing axis is the root cause of mis-gating, mis-placement, and the violation of the registry's own "core never names a module" rule.
- The distinction is industry-canonical, not bespoke: IDE/editor shells (VS Code, IntelliJ) draw a hard line between **core/platform** surfaces and **plugin-contributed features**; CQRS draws it between the **write model** that owns a domain and the **read model** that only projects/aggregates; navigation design (NN/g) separates **utility** surfaces (account/settings/notifications) from **primary** navigation. Encoding KIND simply makes that existing, sourced distinction first-class.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| **A — First-class `kind` axis (product / system-shell / cross-cutting / shared-service) by the CQRS deletion test, orthogonal to platform and layout, with per-kind gating/placement/icon/layout rules (chosen)** | Encodes the missing axis as data; one uniform rule per kind; sourced (Fowler CQRS owns-vs-aggregates, VS Code/IntelliJ core-vs-plugin, NN/g utility-vs-primary); resolves mis-gating, mis-placement and the core-names-a-module coupling at the root; composes with the existing platform (which-hub) and layout (content-shape) axes | One new contract field; per-surface classification discipline (a developer must answer "what kind is this?") |
| B — Keep conflating: no kind, everything is a "module" | Nothing to add | The status quo incoherence — aggregators gated as products, ids hard-coded in core, overlays modelled inconsistently |
| C — Overload `platform` with extra values (e.g. add a `system` platform) | Reuses an existing field | Conflates two orthogonal questions — `platform` answers "which hub does it belong to", KIND answers "what is it"; a `system` platform value tends to sit dead because system surfaces are not a hub |
| D — Derive kind implicitly from the UI `category` enum or the file shape | No new field | Implicit derivation drifts: a display-grouping label inevitably gets applied to the wrong axis (observed downstream: a "system" UI category ended up tagging cross-cutting and shared-service surfaces, not system ones) |

## Decision

Chosen: **Option A — a first-class `kind` axis**, because the four kinds are a real, source-grounded distinction that the registry must represent as data to treat each surface correctly, and because every alternative either preserves the conflation (B), overloads an orthogonal field (C), or drifts through implicit derivation (D).

### 1. The four kinds (the deletion test)

The defining criterion is the **CQRS write-vs-read ownership** test, operationalised as a deletion test — *"delete every other module; what remains?"*:

| Kind | Deletion test | CQRS / precedent |
|---|---|---|
| **PRODUCT** | still has its own content — it owns a domain | the **write model** that owns an aggregate; a plugin-contributed feature (VS Code view-container, IntelliJ tool window) |
| **SYSTEM-SHELL** | has nothing left — it only aggregated/reflected the others, or is shell plumbing | a **read model / projection** over others' events; **core** workbench (VS Code has no `contributes.notifications`; IntelliJ Settings/Notifications are platform services, not plugins) |
| **CROSS-CUTTING** | its rows reference nothing — it overlays other modules' entities via opaque `(entityType, entityId)` refs, owning no entity of its own | a projection keyed on others' aggregates (W3C Web Annotation `target`; Zotero) |
| **SHARED-SERVICE** | it exists to serve consumers via an SPI/port; alone it is an admin/storage surface, not a destination | a port consumed by adapters; may co-exist on a product surface (dual role) |

`kind` is **orthogonal** to the two existing axes: **platform** answers *which hub* a surface belongs to, **layout** answers *what content-shape* it renders, **kind** answers *what it fundamentally is*. A product may use any layout (a calculator product uses a config/sections layout); a system surface may be a config screen (settings) or a stream (notifications).

### 2. Per-kind treatment (the rules)

| | PRODUCT | SYSTEM-SHELL | CROSS-CUTTING | SHARED-SERVICE |
|---|---|---|---|---|
| **Registration** | registered module | not a gated module; a shell-owned page or a registry entry kept ONLY to expose its provider SPI | one uniform overlay shape | a service/port; kind may be primary-kind + a capability flag for dual roles |
| **Gating** | **the only kind in the access-tier catalogue** | never gated (plumbing, available to every authenticated user) | not gated | not gated as a product |
| **UI placement (by role)** | primary navigation (hub + nav + content area) | the **utility area** (NN/g: a separate, always-visible global cluster, canonically top-right) + the shell's persistent regions; **never** a mode-specific rail (a region that exists in only one mode cannot host a cross-mode utility) | a **per-entity action bar** (attach) **plus** a dedicated **aggregate view** ("all my X") — both, mirroring VS Code breakpoints (editor-gutter per-entity + a Breakpoints view listing all) | invoked **inside consumer surfaces** (e.g. an attach picker); optional thin admin view, never a hub product |
| **Layout** | collection / sections / custom | a **FEED** (reverse-chron stream) for aggregator streams, or sections for config | overlay (+ collection/feed for the aggregate view) | overlay/picker inside consumers |
| **Icon channel** | bespoke **full-colour** brand icon wherever the surface does **not** recolour the icon for state — hub/marketing, browsing/nav, and **app-switcher rails** (active shown by a separate indicator, the Google/Odoo/Slack paradigm); **single-colour** only where the surface **tints the icon itself** to signal state (a VS Code-style mono tool-rail) — see AgDR-0203 | generic icon glyph, no brand | generic glyph | generic glyph |
| **Core reference** | by registry accessors only — **never a hardcoded module id** | the shell reaches a system surface only via a **role accessor** (`getXProvider()`), never `getById('<literal>')` | via the uniform action bar by `(entityType, entityId)` | via the SPI port |

### 3. Generic guardrails

- **Core never names a module → role accessors.** The shell references system plumbing by capability/role (`getNotificationProvider()`, `getActivityPanels()`), never by a string id; a lint rule forbidding string-literal `getById('<literal>')` / `getRoutePath('<literal>')` in core/shell code makes the rule mechanical (the registry pattern claims this but it is only enforceable as a rule).
- **FEED is a first-class layout.** Aggregator streams (notifications, activity/history) need a reverse-chron, grouped-by-time stream — a distinct layout added to the open view catalogue, not a record-set "collection".
- **SYSTEM ≠ read-only.** The classifying test is *owns no domain* (a read model / projection over others' events), **not** *non-interactive*. A SYSTEM surface can be highly interactive with its own stream-level actions — notifications sort / filter / mark-read / dismiss / clear; activity/history adds undo/redo over the command log (the read model is a `Query`-side projection, but acting on the projection is still allowed). The FEED layout therefore hosts item + stream actions; it is read-*model*, not read-*only*.
- **One identifier per concern (de-overload).** A surface's registry-correlation key, its access-gating key, any AI-egress/allow-list membership, and any cross-cutting `entityType` vocabulary slug are **different concerns with different lifecycles** and MUST NOT be one overloaded string.

## Consequences

- `ModuleDefinition` (or the consumer's surface manifest) gains a `kind` field (a value, or primary-kind + capability flags for dual roles). It is orthogonal to `platform` and to the layout choice.
- The access-tier gating catalogue lists **only** `product` keys. System / cross-cutting / shared-service surfaces are removed from gating (they are not "Pro features"); any AI-egress or similar allow-list that today reuses the gating catalogue is split into its own constant.
- The shell's utility cluster (account / settings / notifications) is one consistent surface in the canonical regions; system content opens as a feed/panel, not a hub product.
- A consumer migration is bounded: encode `kind`; reclassify mislabelled surfaces; move aggregators out of the gating catalogue; add the FEED layout; add the role-accessor lint. No registry rewrite — the registry/manifest pattern is unchanged, one axis is added.
- **Downstream / consumer concern:** which concrete surface is which kind, the platform/hub names, and the tier-catalogue specifics are the consuming project's own decision (e.g. OLS records them in its `AgDR-LOCAL` classification + migration, governing its own code). This paved-road AgDR defines only the taxonomy + the per-kind treatment pattern.

## Baseline & Deviations

**Baseline:** [VS Code — Extension Capabilities / UX Guidelines (core workbench vs contributed features)](https://code.visualstudio.com/api/ux-guidelines/overview) — **Accessed:** 2026-06-05
**Archived:** https://web.archive.org/web/20260610153844/https://code.visualstudio.com/api/ux-guidelines/overview
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects:**

1. VS Code draws a hard core-vs-contributed line: there is **no `contributes.notifications`** — the notification center is core workbench; extensions only POST via `window.showXMessage`. (System-shell = core, not a contributed feature.)
2. When multiple extensions provide one capability, VS Code resolves the active one by an **explicit default** (`editor.defaultFormatter`), never by name/order. (System surfaces reached by explicit role, not by id.)
3. VS Code surfaces a cross-cutting overlay **both** per-entity and as an aggregate: breakpoints render in the editor gutter AND in a dedicated **Breakpoints** view that "lists all breakpoints in your code". (Cross-cutting = per-entity bar + aggregate view.)

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Number of kinds | VS Code has effectively two (core vs contributed extension) | Four (product / system-shell / cross-cutting / shared-service) | A LIMS/B2B module shell needs the cross-cutting overlay (W3C/Zotero metadata) and the shared-service (SPI port) as explicit kinds, not folded into "extension" |
| Classifying criterion | VS Code's line is "ships with the editor vs installed" | The **CQRS deletion test** (owns a domain write-model vs aggregates a read-model) | A product-vs-system line must be a domain-ownership test, not a packaging one; Fowler CQRS gives the principled criterion |
| Utility placement | VS Code uses an Activity-Bar bottom group + status bar (editor-specific) | The **utility area** abstractly (NN/g: separate global cluster), realised in whatever canonical regions exist in BOTH the consumer's modes — never a mode-specific rail | A SaaS shell is not an editor; the rule is "utility, not primary nav, in a cross-mode region", not "the Activity Bar" |

## Artifacts

- This AgDR
- [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html) — independent-press SourceTier — the write-model-owns / read-model-aggregates criterion (the deletion test)
- [VS Code — Contribution Points reference](https://code.visualstudio.com/api/references/contribution-points) — vendor-docs SourceTier — no `contributes.notifications` → system = core, not a contributed module
- [VS Code — UX Guidelines (Overview / Activity Bar / Notifications / Status Bar)](https://code.visualstudio.com/api/ux-guidelines/overview) — vendor-docs SourceTier — region placement of feature vs system surfaces
- [VS Code — Debugging (Breakpoints view lists all breakpoints)](https://code.visualstudio.com/docs/editor/debugging) — vendor-docs SourceTier — cross-cutting overlay = per-entity gutter + aggregate view
- [IntelliJ Platform — Tool Windows](https://plugins.jetbrains.com/docs/intellij/tool-windows.html) — vendor-docs SourceTier — plugin-contributed tool windows vs platform services (Settings/Notifications)
- [Nielsen Norman Group — Utility Navigation](https://www.nngroup.com/articles/utility-navigation/) — independent-press SourceTier — account/settings/notifications belong in a separate, always-visible utility area (top-right), not primary navigation
- [W3C — Web Annotation Data Model](https://www.w3.org/TR/annotation-model/) — standards-body SourceTier — the cross-cutting overlay/target pattern
- Related (cross-reference, not duplicated): AgDR-0067 (service layer — products are flat feature modules), AgDR-0203 (icon channel — branded vs generic), AgDR-0207 (open view catalogue — FEED is added there as a view). Consumer-LOCAL downstreams record the concrete classification (e.g. OLS: AgDR-LOCAL-0004 registry, -0008 cross-cutting metadata, -0013 notification provider, -0024 shell regions).
