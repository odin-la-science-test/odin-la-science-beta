---
description: Empty AGENTS.local.md (transient agent behavior overrides), preserving only the header comment (AgDR-0159 extension — System 2 of the override mechanism family).
agent: build
---

The user is asking to drop every transient project-local **agent behavior override** from `AGENTS.local.md` (distinct from `/agdr-override-*` which controls paved-road decisions per AgDR-0006). Run the recipe and report its output verbatim:

!`just agent-override-clear`

Then:

1. Confirm the file is reset (header comment preserved, all `## Override added` blocks dropped).
2. Note that the current session's context **still carries** any overrides accepted earlier in this conversation — the file change affects future sessions, not in-memory state. If the user wants the current session to forget too, suggest they `/handoff` to start a fresh session.
3. Note the family : `/agent-override-*` controls **agent behavior** (this command, AgDR-0159) ; `/agdr-override-*` controls **paved-road decisions** (AgDR-0006). This command does NOT touch `agdr.overrides.yaml` or `docs/agdr/local/`.
