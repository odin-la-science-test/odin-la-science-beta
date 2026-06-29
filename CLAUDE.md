# CLAUDE.md

OLS's canonical agent rules live in [`AGENTS.md`](AGENTS.md) (the cross-agent
standard, per **AgDR-0158**). This `CLAUDE.md` is the Claude-Code-native alias:
Claude Code does not yet read `AGENTS.md` natively
([issue #6235](https://github.com/anthropics/claude-code/issues/6235)), so the
import below loads the same content. When OLS finishes the OpenCode bascule
(AgDR-0157), OpenCode reads `AGENTS.md` directly and this alias becomes
redundant.

@AGENTS.md

> Per-developer transient overrides live in the gitignored `CLAUDE.local.md` /
> `AGENTS.local.md` (System 2, AgDR-0159). Sub-package specifics live in nested
> `CLAUDE.md` files (`apps/api`, `apps/web`, `deploy`, `docs`).
