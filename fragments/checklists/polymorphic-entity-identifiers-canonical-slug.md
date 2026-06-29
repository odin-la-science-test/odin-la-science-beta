<!-- Source: AgDR-0231 -->

# Polymorphic entity identifiers — canonical entity-type slug — conformance checklist (AgDR-0231)

Tier-3 manual-review checklist. Applies to every consumer whose cross-cutting overlays (annotation / bookmark / favorite / audit-trail) reference entities by an opaque `(entityType, entityId)` pair. Confirm the entity-type slug is **one canonical value derived from the registry**, shared by all overlays + the audit projection, and **mechanically guarded** — not re-typed per call-site.

## Single source, derived not re-typed

- [ ] The canonical entity-type slug comes from the surface's **registry / definition** declaration; the overlay-wiring factory **derives** it. No overlay call-site passes a free-string entity key.
- [ ] A surface whose entity slug differs from its module key declares the override **once** at the registry level (a stable morph key), validated against the closed allow-list — not re-stated at each overlay.

## One identifier, all consumers, write and read

- [ ] Every cross-cutting overlay (annotation / bookmark / favorite / audit-trail) AND the audit-log projection use the **same** canonical slug.
- [ ] The slug is identical on the **write path** (stored value) and the **read query** (matched value); no layer pluralises or re-derives it.

## Generated allow-list, build-time guard

- [ ] The closed allow-list (morph-map vocabulary) is **generated / derived from the registry**, never a hand-maintained parallel map (AgDR-0204 generated closed-world).
- [ ] A **build-time fitness function** asserts every resolved overlay slug (after declared overrides) is a member of the canonical vocabulary — failing the build, not deferring to a runtime 400.
- [ ] The fitness harness asserts every verifier file is **wired in** (a guard that exists but is not registered is not a guard).

## Derivation

- [ ] Overlay-slug derivation applies **by derivation from the registry declaration** (mirroring AgDR-0224 gating / AgDR-0225 lifecycle), not behind a new per-surface boolean.
