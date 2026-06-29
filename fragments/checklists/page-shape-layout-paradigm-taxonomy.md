<!-- Source: AgDR-0230 -->

# Page-shape / layout-paradigm taxonomy — conformance checklist (AgDR-0230)

Tier-3 manual-review checklist. For any module page, confirm its **page shape** is one of the closed archetypes, realised by a **shell-blessed declarative factory**, not hand-rolled. Page-shape is orthogonal to module-KIND (AgDR-0224), the view-renderer (AgDR-0207) and surface-selection (AgDR-0229).

## Closed axis, factory-realised

- [ ] The page uses a **shell-blessed factory** for its archetype (collection / master-detail / sections / feed / custom-view) — it does not hand-roll a bespoke `page` when an archetype factory exists.
- [ ] The archetype is **inferred from the factory used**, not declared as a redundant `layoutParadigm`/page-shape flag.
- [ ] A new archetype was added to the **closed** catalogue deliberately (a new blessed factory), not by ad-hoc page code that an audit must hand-judge.

## Declare-once → shell-derives

- [ ] The module **declares** content (data/list provider, item + detail renderers, actions as descriptors, deep-link selection key); the **factory derives** the chrome, responsive behaviour, deep-linking, and cross-cutting federations (command palette, notifications).
- [ ] Actions are **descriptors** (per the action-distribution contract), never hand-placed buttons that bypass the action band.

## Master-detail contract

- [ ] A list+detail (communication) page goes through the **master-detail factory** — it does not hand-roll the split.
- [ ] The factory (not the module) provides the **mobile list↔detail toggle**, deep-linking + back/forward via the selection key, and the create affordance derived from the create descriptor.
- [ ] A persistent-session overlay (e.g. an active call) is **not** modelled as a page shape — it is a surface-selection concern (AgDR-0229, global overlay).

## Orthogonality

- [ ] Page-shape is kept orthogonal: it is not folded into module-KIND (a product may be a collection OR a master-detail) nor into the view-renderer catalogue (which picks table/cards/feed _within_ one content area).
