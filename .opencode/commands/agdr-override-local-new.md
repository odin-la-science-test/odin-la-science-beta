---
description: Scaffold a new AgDR-LOCAL file at docs/agdr/local/AgDR-LOCAL-NNNN-<slug>.md for a substantive business-domain override or net-new decision (AgDR-0006 — System 1 of the override mechanism family).
agent: build
---

The user wants to scaffold a new AgDR-LOCAL file documenting a substantive consumer-side decision. The slug supplied is :

> $ARGUMENTS

⚠️ **Methodological gate** : AgDR-LOCAL is reserved strictly for **non-generalizable business-domain decisions**. If the decision is generalizable to any SaaS in the same problem class (auth pattern, healthcheck strategy, choice of test runner, deployment topology, etc.), the correct move is to **rewrite-over the relevant paved-road AgDR upstream** (option 2 of the alignment methodology) or **add a new paved-road AgDR** (option 3) — NOT to write a local. Locals are for things like academic-role enum, project-specific business rules, vertical-specific feature flags — concrete domain logic that doesn't generalize.

If the gate is satisfied, scaffold the file :

!`just agdr-override-local-new "$ARGUMENTS"`

Then :

1. Report the recipe's output verbatim (which path was created).
2. Explain to the user that the file is a **draft scaffold** with TODO placeholders. The user must :
   - Fill in the Y-statement (`> In the context of X, where Y, I decided Z, to achieve W, accepting tradeoff.`)
   - Document Context (why this is domain-specific and non-generalizable)
   - Add Options Considered (the alternatives examined)
   - Document the Decision rationale
   - Document Consequences (what changes for the consumer)
   - Baseline & Deviations (mark N/A if no industry baseline exists — domain-specific decisions often won't have one)
   - Artifacts (cross-refs to code / data / external sources)
3. Mention that if this AgDR-LOCAL supersedes a paved-road AgDR, the user should uncomment the `supersedes: AgDR-NNNN` line in the frontmatter — R32 (BLOCKING) will reject a state where the same AgDR is both disabled in `agdr.overrides.yaml` AND superseded by an AgDR-LOCAL.
4. Remind the user to `git add docs/agdr/local/AgDR-LOCAL-NNNN-<slug>.md` and commit — AgDR-LOCAL files ARE committed (team-wide, audit trail).
5. Note the family : `/agdr-override-*` controls **paved-road decisions** (this command, AgDR-0006) ; `/agent-override-*` controls **agent behavior** (AgDR-0159). Don't mix.
