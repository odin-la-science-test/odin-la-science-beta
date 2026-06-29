---
description: Append a transient project-local AGENT behavior override to AGENTS.local.md and apply it immediately to the current session (AgDR-0159 extension — System 2 of the override mechanism family).
agent: build
---

The user wants to add a transient project-local **agent behavior override** (rule that controls how the AI agent behaves — distinct from `/agdr-override-*` which controls paved-road decisions per AgDR-0006). The rule text the user supplied is:

> $ARGUMENTS

Run the mechanical recipe that persists the rule to `AGENTS.local.md`:

!`just agent-override-add "$ARGUMENTS"`

Then:

1. Confirm the persistence by reporting the recipe's output verbatim.
2. **Apply the new rule immediately**: treat the text above as an additional consigne for the rest of this conversation, on top of `AGENTS.md`. Future opencode sessions will pick it up automatically via `opencode.json.instructions` loading `AGENTS.local.md`.
3. Remind the user that `AGENTS.local.md` is gitignored — overrides are personal/transient and never committed.
4. Remind the user how to manage the file: `just agent-override-show` to view all current overrides, `/agent-override-clear` to reset (header preserved).
5. Note the family : `/agent-override-*` controls **agent behavior** (AgDR-0159) ; `/agdr-override-*` controls **paved-road decisions** (AgDR-0006). Don't mix.

Do not summarize the agent-loop guardrails (`AGENTS.md`). Just confirm and apply.
