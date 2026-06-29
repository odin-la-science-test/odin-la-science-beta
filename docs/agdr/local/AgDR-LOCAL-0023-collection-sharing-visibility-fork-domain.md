---
id: AgDR-LOCAL-0023
timestamp: 2026-05-30T12:00:00Z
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
user_validated_date: 2026-06-12
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    invocation: automated
    config: apps/api/prisma/schema.prisma
governs:
  - apps/api/src/modules/collection/**
---

# Collection sharing, visibility & fork — the OLS instance of the resource-sharing model

> In the context of OLS collections — the org-records overlay that groups lab work for sharing, I decided the Collection becomes organisation-owned (creator kept as attribution) and its access must propagate to the records it carries via one shared resolver, to reconcile it with the org-owned records of AgDR-LOCAL-0038, accepting a migration plus an access-resolver plus member/fork UI.

## Context

- The **collection** is the OLS unit users share and reuse (`apps/api/src/modules/collection/`). It is the [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) sharing overlay (owner + member roles + three-tier visibility + edit policy + fork-with-lineage) applied to OLS lab work. This LOCAL records the concrete mapping — but it is **no longer a retroactive doc of shipped, coherent code**: a 2026-06-12 audit found two breaks that turn it into a decision that mandates work.
- **Break (a) — incoherence with AgDR-LOCAL-0038.** On 2026-06-12, [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) moved the lab/compliance **records** from user `ownerId` to `organizationId` ownership (author kept as `createdById`), to satisfy ALCOA+ Enduring/Available retention. But the Collection overlay was **left user-owned** (`Collection.ownerId`). A user-owned PRIVATE collection over org-owned records is incoherent: it grants nothing (the records are already the lab's) and blocks nobody, yet only the collection's individual creator can file org-owned records into it — exactly the orphaning AgDR-LOCAL-0038 set out to kill, re-introduced one layer up.
- **Break (b) — the sharing is an island.** The `canView`/`canEdit`/membership/visibility/fork machinery exists **only on the Collection object**: **no module service consults it**. `collectionId` is a write-only label on all **17** carrying models; every record read is scoped purely by `ownerId`/`organizationId`, and the member-management + fork UIs are **unbuilt**. So sharing a collection does **not** propagate to the records it groups — the overlay is decorative.
- **Gate A (existing AgDRs).** Maps onto, must not contradict: paved [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) (the generic model — now carrying the org-owned-container principle); [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (the org-owned-records decision this overlay must match); [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (CASL + scoped `where` is the isolation mechanism; tenant-RLS N/A for OLS); [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) (the `Organization` the ORGANIZATION tier resolves against); [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (the `BaseCollectionService` + `createdById` attribution idiom this reuses).
- **Gate B (scope).** Local: OLS's domain mapping of how its shareable container relates to its org-owned records — not a generalisable primitive (that is AgDR-0213). Net-new behaviour, not a retroactive note.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Org-owned Collection (`organizationId` owning + `createdById` attribution) + access propagates to records via one shared resolver (chosen)** | Reconciles the overlay with AgDR-LOCAL-0038 (records and their container share one owner); matches GitHub org-repos + Benchling org-projects convergent prior art; the share finally reaches the records; one resolver, no per-module drift | A schema migration (replace `ownerId`) + an access-resolver every module consults + member/fork UI to build |
| Leave Collection user-owned (status quo) | Zero diff | The break (a)+(b) above — incoherent with LOCAL-0038, and a decorative island that grants/blocks nothing on org-owned records |
| Per-record / per-fiche independent ACLs | Maximum granularity | "ACL sprawl" anti-pattern — Benchling/SciNote share at container level with record inheritance; only eLabFTW is per-record and even it wraps it in a restrictive base-tier + additive grant. Free-form per-record ACLs are explicitly out of scope (see Deferred) |

## Decision

The Collection becomes the **organisation-owned shareable container** for org-owned lab records, and its access **propagates to those records through one shared access-resolver every module consults**, **because** AgDR-LOCAL-0038 made the records `organizationId`-owned and a user-owned container over org-owned records is the documented orphaning anti-pattern (GitHub puts shared repos in an organisation where _"organization owners have admin access to every repository owned by the organization"_; Benchling makes lab projects org-owned so PIs keep access through churn), while the existing island — `collectionId` as a write-only label no service reads — means the share never reaches the records it is supposed to govern. This is the same org-owned-container principle [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) now carries, instantiated for OLS.

### The concrete mapping (target model)

| AgDR-0213 concept | OLS collection implementation | Source |
|-------------------|-------------------------------|--------|
| Owner | `Collection.organizationId` (`BigInt`, owning FK, `onDelete: Restrict`) + `Collection.createdById` (`BigInt?`, attribution, `onDelete: SetNull`) — replaces the user `ownerId` | `schema.prisma` |
| Membership + role | `CollectionMembership` + `POST :id/members` / `DELETE :id/members/:userId` (`addMember`/`removeMember`) | `collection.controller.ts` |
| Role ladder `VIEWER` < `EDITOR` | `enum CollectionRole { VIEWER, EDITOR }` | `schema.prisma` |
| Three-tier visibility | `enum CollectionVisibility { PRIVATE, TEAM, PUBLIC }` (`ORGANIZATION`→`TEAM`, source-grounded — see §Visibility-tier semantics) | `schema.prisma` |
| Edit policy (write ≠ read) | `enum CollectionEditPolicy { OWNER_ONLY, COLLABORATORS, TEAM }` (`ORGANIZATION`→`TEAM`) | `schema.prisma` |
| Fork (copy-with-lineage) | `POST :id/fork`, `forkable` flag, `forkedFromId` pointer, `canFork` | `collection.controller.ts` |
| **Record inheritance** | a record carrying a `collectionId` inherits the collection's access — a collection VIEWER/EDITOR can see/edit its records through each module's endpoints, resolved by **one shared access-resolver**, not per-module ad hoc | (to build) |
| Server-side enforcement | `canView`/`canEdit` on the collection **plus** the shared resolver every carrying module calls | `collection.service.ts` (+ resolver) |

Visibility governs read, edit-policy governs write; a fork is owned independently and `forkable: false` by default (no fork chains). `organizationId` is stamped from the caller's active org exactly as AgDR-LOCAL-0038 stamps records, via the `BaseCollectionService` (AgDR-LOCAL-0032).

### Visibility-tier semantics (sourced) + solo users

The authoritative tier models put the broad tier behind an explicit **trust boundary**: GitHub is Private / **Internal (enterprise members)** / Public (internet); eLabFTW (verified) is UserOnly/User / **MyTeams** / Organization (all instance-registered) / **Full (anonymous public)**. The broad tier is therefore _either_ an enterprise-of-orgs _or_ genuinely-anonymous publishing — never "every tenant on the instance," because independent tenants share no trust. **OLS has no enterprise-of-labs boundary**: `SupervisionRelationship` is `organizationId`-scoped (`schema.prisma` — supervision lives _inside_ a lab, AgDR-LOCAL-0006), so each lab/org is an independent tenant (a hospital and a pharma on one instance trust each other zero). The three tiers therefore resolve, for OLS, to:

| Tier | Sourced meaning for OLS | Prior art |
|------|-------------------------|-----------|
| `PRIVATE` | creator + explicitly-added members (`CollectionMembership`) | GitHub private; eLabFTW UserOnly/User |
| `TEAM` | the **whole owning lab/org** — the _only_ "internal" tier OLS has a trust boundary for (the lab). **Not** a sub-team (OLS has no sub-team model); **not** cross-lab | eLabFTW **Team** (`MyTeams`); Notion teamspace; Slack workspace |
| `PUBLIC` | **genuinely public, read-only, opt-in publishing** (a discoverable protocol-library entry, protocols.io-style) — surfaced through the explicit share-link path (the `quickshare` module's `shareCode`), **not** an automatic "every authenticated OLS account can see it" | GitHub public (internet); eLabFTW Full (anonymous) |

**Correction the current code needs (not a new tier):** `collection.service.ts` `canView` returns `true` for `PUBLIC` to _any_ authenticated user — i.e. the current `PUBLIC` silently means "all OLS accounts across all independent labs," an **un-sourced cross-tenant exposure** (no source grants the broad tier without a trust boundary). `PUBLIC` must mean _intentional public publishing_ (read-only, opt-in), routed through the explicit share mechanism; there is **no** "all-instance-users" tier, because OLS's topology gives it no trust boundary to rest on.

**Terminology — the enum itself is renamed from source, not kept from the current state.** The shipped enum is `CollectionVisibility { PRIVATE, ORGANIZATION, PUBLIC }`, but `ORGANIZATION` is **actively mislabelled** against the most relevant prior art: in eLabFTW (the closest ELN, verified) the user-facing ladder is _Only-me → Team → Organization → Public_, where **`Team` is the lab-group tier** (OLS's middle meaning) and **`Organization` is the _broadest_ instance-wide tier** ("all registered users") — i.e. eLabFTW's `Organization` is precisely the cross-tenant level OLS **rejects**. Keeping `ORGANIZATION` for OLS's "my lab" tier therefore names it after the opposite concept. **Decision (source-grounded, build-phase rename, zero churn cost):** rename the middle tier to **`TEAM`** across the stack — `enum CollectionVisibility { PRIVATE, TEAM, PUBLIC }` and the edit-policy peer `enum CollectionEditPolicy { OWNER_ONLY, COLLABORATORS, TEAM }` (was `ORGANIZATION`) — matching eLabFTW `Team` + the dominant B2B convention (Notion teamspace, Slack/Google workspace). `PRIVATE` and `PUBLIC` are already source-correct and unchanged. The owning FK stays `organizationId` (the entity is the `Organization`); the _visibility tier_ that resolves against it is named `TEAM` (eLabFTW does exactly this: a `Team` tier resolving against the Team entity). i18n: `TEAM` → "Team" / "Mon labo" (FR), `PRIVATE` → "Private/Privé", `PUBLIC` → "Public".

**Fork is a product feature — label it "Duplicate", never "fork".** The fork action ships in the regular app UI (collection settings), for lab users, not developers. "Fork" is VCS jargon; the consumer-product convention is **Duplicate / Make a copy** (Notion "Duplicate", Google Docs "Make a copy", eLabFTW "Duplicate"). Code/AgDR keep the technical `fork`/`forkable`/`forkedFromId` vocabulary (the AgDR-0213 copy-with-lineage concept); every user-facing string says "Duplicate"/"Dupliquer", and the auto-generated copy name is "Copie de <name>". Same split as TEAM: stable technical name, jargon-free user label.

**Solo users — org-ownership costs them nothing.** Every user gets a **personal lab** (a single-member `Organization`, themselves `OWNER`) at signup (`auth.service.ts`, AgDR-LOCAL-0006 trip-wire (h) / AgDR-LOCAL-0038). So an org-owned collection for a solo worker belongs to _their own_ personal org — effectively theirs — exactly GitHub's "a solo dev can own a personal organisation" path. Org-ownership is universal and uniform: solo ⇒ your personal lab, team ⇒ the shared lab. No separate user-owned code path is needed.

### Scope boundary / deferred — per-record ACLs are NOT adopted

Free-form per-RECORD/per-fiche independent ACLs are deliberately **not** built now. The domain evidence converges on **container-level sharing with record inheritance** (Benchling, SciNote); eLabFTW is the lone per-record outlier, and even it wraps sharing in a restrictive **base-visibility-tier + additive grant** model rather than free ACLs. Free-form per-record ACLs are the "ACL sprawl" anti-pattern. If finer grain is ever genuinely needed, the proven pattern to adopt — in a **new AgDR**, not here — is base-visibility-tier + additive grants. Not now.

## Consequences

- **Schema migration** (build-phase, zero-users reset per `CLAUDE.local.md`): `Collection.ownerId` is replaced by `organizationId BigInt` (owning, `onDelete: Restrict`) + `createdById BigInt?` (attribution, `onDelete: SetNull`), mirroring the AgDR-LOCAL-0038 record pattern. `findAllByOwner` becomes org-membership-scoped.
- **Access-resolver to build**: a single shared resolver (consumed by every one of the 17 carrying modules) answers "can this caller view/edit this record?" by combining the record's own `organizationId`/`createdById` scope **with** the inherited access of its `collectionId`. This closes the island — `collectionId` stops being a write-only label. No per-module bespoke logic.
- **Member-management + fork UI to build**: the add/remove-member surface and the fork action are currently unbuilt; this decision puts them in scope.
- **Authorization stays CASL + scoped `where`** (AgDR-0135); tenant-RLS remains N/A (0135 carve-out) — a flat `owner_id` RLS would break exactly this sharing.
- **No transitive/derived access** (org-of-orgs): if ever needed, AgDR-0213 says escalate to a real ReBAC engine in a new AgDR, not extend membership ad-hoc.
- **Ownership-model change PO-validated 2026-06-12** (Gabriel Mille): the user→org ownership move, record inheritance, the sourced visibility-tier semantics, and the `ORGANIZATION`→`TEAM` enum rename were reviewed and validated against the cited sources. `user_validated_date` is updated to 2026-06-12 accordingly (the materially-changed decision carries a fresh validation, replacing the 2026-05-30 mapping).
- **Enum rename touches the contract** (AgDR-0077 OpenAPI + orval): `CollectionVisibility`/`CollectionEditPolicy` `ORGANIZATION`→`TEAM` regenerates `apps/api/docs/openapi.json` + the web client; a one-shot build-phase Prisma migration renames the enum value (zero-users reset per `CLAUDE.local.md`).
- Docs updated same commit (AgDR-0147): `reference/modules.md` where collection sharing + record inheritance is described.
- **Settings surface is apply-direct** (AgDR-0202 settings extension, 2026-06-12): the collection settings panel drops its Save/Cancel footer — name auto-saves on blur, toggles/policies apply on interaction; widening visibility (`PRIVATE` → `TEAM`/`PUBLIC`) and container deletion go through a dedicated confirmation (Danger-Zone pattern), not a Save button.

## Baseline & Deviations

**Baseline:** [GitHub — About repositories (visibility + fork)](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories) + [GitHub — Access permissions on GitHub (org-vs-user ownership)](https://docs.github.com/en/get-started/learning-about-github/access-permissions-on-github) (the org-owned-container + visibility-ladder + fork model adopted via [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md); the org-owned-records regulatory baseline by reference to [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md)) — **Accessed:** 2026-06-12
**Archived:** https://web.archive.org/web/2026/https://docs.github.com/en/get-started/learning-about-github/access-permissions-on-github
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Role ladder | GitHub: Read / Triage / Write / Maintain / Admin (5 roles) | `VIEWER` < `EDITOR` (2 roles) | Two roles cover the lab/academic read/write case; extend upward toward GitHub's fuller ladder when needed (per AgDR-0213) |
| Fork policy | GitHub: public repos forkable by default | `forkable: false` by default (opt-in), no fork chains | Lab collections are not public-by-default; forking is an explicit owner choice |
| Sharing granularity | eLabFTW: per-record sharing exists | Container-level sharing + record inheritance only | Per-record ACLs are the "ACL sprawl" anti-pattern; Benchling/SciNote share at container level and even eLabFTW wraps it in base-tier + additive grants — deferred to a future AgDR if ever needed |

**Verified aspects:**

- Org-owned shareable container — GitHub puts shared repos in an organisation (_"organization owners have admin access to every repository owned by the organization"_); Benchling makes lab projects org-owned. Adopted as `Collection.organizationId` owning + `createdById` attribution (via AgDR-0213).
- Three-tier visibility — `CollectionVisibility { PRIVATE, ORGANIZATION, PUBLIC }` matches GitHub's private/internal/public ladder (via AgDR-0213).
- Fork-with-lineage — `forkable` + `forkedFromId` + `canFork` match GitHub's copy-with-lineage (via AgDR-0213).
- Record inheritance over per-record ACLs — Benchling/SciNote share at container level with inheritance; the cautionary user-anchored containers (LabArchives, RSpace) need transfer/clone overlays, confirming the org-owned + inheritance model.

## Artifacts

- This AgDR (decision that mandates a migration + access-resolver + member/fork UI — no longer a retroactive note of shipped code)
- Governs `apps/api/src/modules/collection/**`
- Companion: [AgDR-0213](../AgDR-0213-resource-sharing-visibility-fork-model.md) (the generic org-owned-container model), [AgDR-LOCAL-0038](AgDR-LOCAL-0038-compliance-record-org-owned-author-attribution.md) (org-owned records — the decision this overlay reconciles with + its PIC/S/ISO/MHRA/WHO regulatory baseline by reference), [AgDR-0135](../AgDR-0135-casl-postgres-rls-as-authorization-stack.md) (authorization stack), [AgDR-LOCAL-0006](AgDR-LOCAL-0006-academic-organization-model-type-roles-supervision.md) (the org the ORGANIZATION tier resolves against), [AgDR-LOCAL-0032](AgDR-LOCAL-0032-product-crud-lifecycle-base-service-and-history-overlay.md) (BaseCollectionService + attribution idiom)

External sources:

- [GitHub — About repositories (visibility + fork)](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories) — three-tier visibility + fork-with-lineage (via AgDR-0213)
- [GitHub — Access permissions on GitHub](https://docs.github.com/en/get-started/learning-about-github/access-permissions-on-github) — personal-account repo = owner + collaborators (single-owner); the model the org container is the recommended growth path from
- [GitHub — Types of GitHub accounts](https://docs.github.com/en/get-started/learning-about-github/types-of-github-accounts) — organisations own shared resources; org-vs-user ownership prior art for the org-owned container
- [GitHub — Repository roles for an organization](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) — org owners have admin access to every repo owned by the organisation
- [Benchling — collaborative cloud ELN/LIMS (org-owned projects)](https://www.benchling.com/) — regulated-lab prior art: the shareable container is organisation-owned so PI/admins keep access through personnel churn
- [LabArchives — research ELN (user-anchored container, cautionary)](https://www.labarchives.com/) — individual-anchored ownership needs manual transfer/clone overlays on personnel churn
- [RSpace (ResearchSpace) — research data ELN (user-anchored container, cautionary)](https://www.researchspace.com/) — same user-anchored orphaning pattern, patched by ownership-transfer overlays
