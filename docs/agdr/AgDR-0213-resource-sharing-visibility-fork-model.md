---
id: AgDR-0213
timestamp: 2026-05-30T11:00:00Z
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
user_validated_date: 2026-05-30
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/resource-sharing-visibility-fork-model.md
---

# Resource sharing, visibility & fork model — owner + membership roles, three-tier visibility, copy-with-lineage

> In the context of a collaborative SaaS with shareable resources, I decided to standardise one sharing model — owner + member roles, three-tier visibility (private/organization/public), an edit policy, and fork-with-lineage — to achieve a uniform collaboration surface, accepting that each entity opts in and maps the tiers itself.

## Context

- Every collaborative SaaS has the same recurring need: a resource has an **owner**, can be **shared** with specific people at a given permission, has a **visibility** scope, and can sometimes be **copied/forked** by others. Re-deciding this per entity produces drift (one entity uses booleans, another a role enum, a third an ACL string).
- The canonical references converge on the same shape:
  - **GitHub** uses a three-tier visibility ladder. Quoted: _"Public repositories are accessible to everyone on the internet. Private repositories are only accessible to you, people you explicitly share access with, and, for organization repositories, certain organization members."_ plus an **internal/organization** tier ([GitHub — About repositories](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories)).
  - **Forking** is copy-with-lineage. Quoted: a fork is _"A new repository that shares code and visibility settings with the original 'upstream' repository."_ (same source).
  - **Google Zanzibar** is the canonical authorization model: _"a global system for storing and evaluating access control lists"_ expressing access as **relationships** (membership/ACL) between users and objects, used by Drive, Calendar, Photos, etc. ([Zanzibar, USENIX ATC 2019](https://research.google/pubs/pub48190/)). Our per-resource membership table is a small, bounded instance of this relationship model.
- This is a **mechanically-unenforceable design standard** (no linter proves a new entity's sharing model is coherent), so it is a baseline + a PR-review checklist.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Standard model: owner + member roles + 3-tier visibility + edit policy + fork-with-lineage (chosen)** | One predictable collaboration shape across all entities; maps to GitHub/Zanzibar prior art; bounded (no full policy engine) | A small contract each entity must implement; needs review discipline |
| Per-entity ad-hoc sharing | Local freedom | Drift — every entity invents its own; no uniform UX or audit |
| Full ReBAC policy engine (Zanzibar-style graph) | Maximum expressiveness | Massive over-engineering for direct-membership needs; ops + latency cost |
| Visibility only, no membership | Simplest | Can't share with specific people; "share with X as editor" is impossible |

## Decision

Standardise the sharing model on **owner + explicit member roles + a three-tier visibility ladder + an edit policy + fork-with-lineage**, **because** it is the prior-art-convergent shape (GitHub visibility + fork; Zanzibar relationship-based ACLs) that covers the real collaboration needs without a policy-engine's cost. 0 innovation tokens.

### The model

1. **Owner** — every shareable resource has exactly one owning principal (user or org).
2. **Membership + role** — sharing is an **explicit membership** record (the Zanzibar "relationship") granting a **role**. The baseline role ladder is `VIEWER` < `EDITOR` (entities may extend, never reduce below read/write).
3. **Visibility** — a three-tier ladder: `PRIVATE` (owner + explicit members) → `ORGANIZATION` (any member of the owner's org) → `PUBLIC` (anyone). Mirrors GitHub private/internal/public.
4. **Edit policy** — who may write, orthogonal to visibility: `OWNER_ONLY` → `COLLABORATORS` (members with `EDITOR`) → `ORGANIZATION`. Visibility governs read; edit policy governs write.
5. **Fork (copy-with-lineage)** — an opt-in `forkable` flag; forking creates a new owned copy that **records its origin** (a `forkedFrom` lineage pointer) and starts from the source's content, per GitHub's fork semantics. The fork is independently owned and not forkable by default.

Authorization is enforced server-side (a `canView` / `canEdit` decision per request), never trusted from the client.

### Owner of a shared container holding org-owned records

When the resource's **records are tenant/organisation-owned**, the shareable **container** that groups them SHOULD itself be **org/tenant-owned** (the creator kept only as an attribution field), not user-owned. User-ownership of a container over org-owned records is the documented **orphaning anti-pattern**: the container's access dies with the individual, while the records it groups outlive them.

The prior art converges. GitHub: a repo owned by a personal account has exactly _"two permission levels: the repository owner and collaborators"_ (single-owner), whereas an organisation-owned repo gets every org owner — _"In addition to managing organization-level settings, organization owners have admin access to every repository owned by the organization"_ ([GitHub — access-permissions-on-github](https://docs.github.com/en/get-started/learning-about-github/access-permissions-on-github), [repository-roles-for-an-organization](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization)). GitHub's own escape hatch when a personal-account repo needs team-grade access is to transfer it into an org, where _"the original owner of the repository is added as a collaborator on the transferred repository"_ — i.e. the creator is kept as attribution, the org becomes the owner ([GitHub — transferring-a-repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository)). Benchling (regulated ELN) makes lab **projects org-owned** so PI / org-admins retain access through personnel churn. The cautionary counter-examples are the user-anchored containers (LabArchives, RSpace): they patch the resulting orphaning with manual ownership-transfer / clone / "don't remove the departing user" overlays — i.e. the individual-ownership IS the orphaning problem.

This generalises to the container the same retention duty that record-ownership decisions place on the records it groups: a shared container is org-owned, the visibility tiers (PRIVATE / ORGANIZATION / PUBLIC) and edit policy layer on top, and the creator survives as attribution, never as the owning principal.

## Consequences

- New `fragments/checklists/resource-sharing-visibility-fork-model.md` aggregated into the PR template (AgDR-0155): owner present? membership+role? 3-tier visibility? edit policy distinct from visibility? fork records lineage? server-side `canView`/`canEdit`?
- Each entity declares its own tables/enums but maps to these tier names; consumers record the concrete entity in their own AgDR.
- Bounded: this is direct-membership, not a relationship graph — if an entity outgrows it, escalate to a real ReBAC engine in a new AgDR.
- McKinley innovation tokens: **0**.

## Baseline & Deviations

**Baseline:** [GitHub — About repositories (visibility + fork)](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories) + [Google Zanzibar (USENIX ATC 2019)](https://research.google/pubs/pub48190/) — **Accessed:** 2026-05-30 (both re-fetched and quoted below)
**Archived:** https://web.archive.org/web/20260529185432/https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories
**SourceTier:** vendor-docs
**Alignment:** Partial

**Verified aspects (quoted from the fetched sources):**

- **Three-tier visibility** — GitHub: _"Public repositories are accessible to everyone… Private repositories are only accessible to you, people you explicitly share access with, and… certain organization members"_ + internal/organization tier. Adopted as PRIVATE / ORGANIZATION / PUBLIC.
- **Fork = copy-with-lineage** — GitHub: a fork is _"A new repository that shares code and visibility settings with the original 'upstream' repository."_ Adopted as `forkable` + `forkedFrom`.
- **Sharing as relationships** — Zanzibar: _"a global system for storing and evaluating access control lists"_ over user↔object relationships. Our membership table is a bounded instance.

**Deviations:** (where we deliberately do less than the references)

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Authorization engine | Zanzibar: a global relationship graph + policy language | Direct per-resource membership rows + a fixed role ladder | Zanzibar's scale/expressiveness is unjustified for direct sharing; escalate only if an entity needs transitive/derived relations |
| Roles | GitHub: _"From least access to most access… Read, Triage, Write, Maintain, Admin"_ (Read can fork, Write can push) | Baseline `VIEWER` < `EDITOR` (extensible) | Two roles cover the common read/write case; entities extend upward toward GitHub's fuller ladder when needed |

## Artifacts

- This AgDR
- `fragments/checklists/resource-sharing-visibility-fork-model.md`
- Companion: [AgDR-0135 family — authorization stack] in consuming projects; the OLS instance is its `collection` entity (an OLS-LOCAL AgDR)

External sources:

- [GitHub — About repositories (visibility + fork)](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories)
- [GitHub — Repository roles for an organization (role ladder + org-owner admin access to every org repo)](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization)
- [GitHub — Types of GitHub accounts (personal account owns resources individually vs organisation-owned)](https://docs.github.com/en/get-started/learning-about-github/types-of-github-accounts) — org-vs-user ownership prior art for the shared-container principle
- [GitHub — Access permissions on GitHub (personal-account repo = owner + collaborators only)](https://docs.github.com/en/get-started/learning-about-github/access-permissions-on-github) — the single-owner personal-account model the org model is the recommended growth path from
- [GitHub — Transferring a repository (personal → org keeps original owner as a collaborator)](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository) — creator-kept-as-attribution when ownership moves to the org
- [Benchling — collaborative cloud ELN/LIMS (org-owned projects)](https://www.benchling.com/) — regulated-lab prior art: shareable container is organisation-owned so PI/admins keep access through personnel churn
- [Google Zanzibar: Consistent, Global Authorization System (USENIX ATC 2019)](https://research.google/pubs/pub48190/)
