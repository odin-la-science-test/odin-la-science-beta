---
title: 'Glossary'
description: 'Shared vocabulary — C4 levels + project domain terms.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0147', 'AgDR-LOCAL-0024', 'AgDR-0224', 'AgDR-LOCAL-0030']
---

# Glossary

Shared vocabulary for the architecture docs (AgDR-0147). The C4 section is the
paved-road seed; **extend the Domain section per project**.

## C4 vocabulary

- **System** — the product as a whole, plus the external systems and people it interacts with (C4 level 1, see [`context.md`](context.md)).
- **Container** — a separately deployable/runnable unit (a service, SPA, database, proxy). Not a Docker container specifically (C4 level 2, see [`containers.md`](containers.md)).
- **Component** — a grouping of related functionality inside a container (e.g. a feature module). C4 level 3.
- **Code** — classes/functions inside a component. C4 level 4 — never hand-drawn; generated only when needed.
- **Actor** — a human role or external system that interacts with the System.

## Domain (OLS)

- **Organization** — a lab/institution boundary; carries a tier + discount (the OLS analogue of a tenant).
- **User** — an authenticated principal; role is `GUEST`, `USER`, or `SITE_ADMIN`.
- **Guest** — an anonymous principal with a real anonymous JWT, limited to free modules.
- **Effective access tier** — the resolved access level (FREE / PRO) computed from the user's role + active organization membership.
- **Module** — a registered feature surface (`ModuleDefinition`); the core never references one by name (registry pattern). Most are **products**, but other KINDs also register — see **Module KIND**.
- **Module KIND** — what a registered surface _is_, by the deletion test "_delete every other module — what's left?_" (AgDR-0224 / LOCAL-0030), orthogonal to `platform` and layout: **product** (owns a domain — gated, primary nav, brand icon), **system** (owns nothing, aggregates others — utility area, never gated, FEED layout), **cross-cutting** (overlays others' entities by `(entityType,entityId)` — LOCAL-0008), **shared-service** (consumed via an SPI port).
- **Utility cluster** — the always-available account / settings / notifications-bell group, **top-right of the header in both modes** (NN/g utility navigation); never primary nav, never gated; reached by role accessor, never a hardcoded module id.
- **FEED** — the reverse-chron, grouped, **interactive** aggregator-stream layout for SYSTEM surfaces (notifications, history); AgDR-0207 §10. Read-_model_, not read-_only_.
- **Collection** — a module's set of records rendered through the shared collection layout (table/cards/…).
- **Atlas** — the scientific-catalog module family (bacteriology, mycology…).
- **Taxon / BacterialStrain** — the Darwin-Core catalog model (BacDive-anchored) for the bacteriology Atlas.
- **LIMS** — Laboratory Information Management System (inventory, traceability, audit trail, QC).
- **SOP** — Standard Operating Procedure (versioned, double-signature validation in the Quality module).

## Shell regions (canonical — AgDR-LOCAL-0024)

The one canonical name per shell region, used in code, docs, and by agents. One shell construction renders them; **mode** (Classic/IDE) + **device** (Desktop/Mobile) are parameters. _(Some components still carry legacy names pending the LOCAL-0024 rename.)_

- **Title Bar** — top global strip: app/module menus + global navigation (breadcrumb, history back/fwd). Undo/redo is **not** here — it lives in the History Panel (AgDR-0197).
- **Activity Bar** — compact icon rail that opens/switches panels in the Activity Panel.
- **Activity Panel** — the side zone the Activity Bar opens; **distinct** from the two side bars.
- **Primary Side Bar** — main side-panel zone (default left, AgDR-LOCAL-0026).
- **Secondary Side Bar** — auxiliary side-panel zone (default right).
- **Panel** — bottom dock.
- **Editor Area** — content + **Tab Bar** + editor groups (split view).
- **Module Action Band** — the per-module bar: identity + view toggle + ≤3 primary actions + overflow (contents per AgDR-LOCAL-0025).
- **Status Bar** — bottom information strip. **Full in IDE**; in Classic a **minimal conditional rendering** for the essential offline/sync indicator only (LOCAL-0024 §101).
- **Navigation Bar (mobile)** — bottom navigation on mobile.
- **Utility cluster** — account / settings / notifications-bell, top-right of the header in **both** modes (see Domain section); not a VS Code workbench part — the OLS shell's global utility area. The online/sync indicator is **passive status → the Status Bar**, not the cluster; the history browser is an **IDE-tier Timeline view**, not the cluster.
