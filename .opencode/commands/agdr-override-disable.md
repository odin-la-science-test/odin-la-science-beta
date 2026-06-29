---
description: Append a trivial disable entry to agdr.overrides.yaml for a paved-road AgDR that doesn't apply to this consumer (AgDR-0006 — System 1 of the override mechanism family).
agent: build
---

The user wants to disable a paved-road AgDR for this consumer project. Arguments :

> $ARGUMENTS

Parse `$ARGUMENTS` as `<AgDR-NNNN> <rationale>` (first token is the AgDR id matching `AgDR-NNNN` 4-digit pattern, rest is the inline rationale comment). If the parse fails or the AgDR id is malformed, stop and ask the user to retry with the correct format.

⚠️ **Methodological gate** : `agdr-override-disable` is reserved strictly for **non-generalizable business-domain disables**. If the AgDR being disabled covers an engineering pattern (auth, healthcheck, idempotency, observability, CI, security, payment stack, etc.), the correct move is one of :

1. **Refacto this consumer to adopt the paved-road AgDR** (option 1 of the alignment methodology).
2. **Rewrite-over the paved-road AgDR upstream** if you have a generalizable reason it's wrong (option 2).
3. **Add a new paved-road AgDR** if no existing AgDR fits (option 3).

Only proceed with disable if you have confirmed with the user that the AgDR is genuinely **non-applicable** to this consumer's business domain (typical case : the consumer doesn't have the feature the AgDR governs and never will). Reject the disable if it looks like a workaround for misaligned engineering.

If the gate is satisfied, run the recipe :

!`just agdr-override-disable "<AgDR-NNNN>" "<rationale>"`

Then :

1. Confirm the persistence by reporting the recipe's output verbatim.
2. Remind the user that `agdr.overrides.yaml` IS committed (unlike `AGENTS.local.md`) — the disable is a team-wide decision recorded in git history.
3. Remind the user that R31 (BLOCKING) will validate at next `spr verify` that the AgDR-NNNN referent exists in the vendored mirror — typos will be caught.
4. Note the family : `/agdr-override-*` controls **paved-road decisions** (this command, AgDR-0006) ; `/agent-override-*` controls **agent behavior** (AgDR-0159). Don't mix.
