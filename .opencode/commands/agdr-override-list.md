---
description: List all current paved-road decision overrides — disables in agdr.overrides.yaml + AgDR-LOCAL files in docs/agdr/local/ (AgDR-0006 — System 1 of the override mechanism family).
agent: build
---

The user wants a complete view of the current paved-road decision overrides. Run the recipe and report its output verbatim :

!`just agdr-override-list`

Then briefly explain the output structure to the user :

- The `agdr.overrides.yaml` section shows trivial disables (one-line YAML entries `- AgDR-NNNN  # rationale`). These declare paved-road AgDRs that don't apply to this consumer.
- The `docs/agdr/local/` section shows substantive AgDR-LOCAL files (replace/amend/net-new business-domain decisions). For each entry, the AgDR-LOCAL id, title, and `supersedes:` field (if any) are shown.

If the user wants to inspect a specific AgDR-LOCAL, suggest `cat docs/agdr/local/AgDR-LOCAL-NNNN-<slug>.md`.

Note the family : `/agdr-override-*` controls **paved-road decisions** (this command, AgDR-0006) ; `/agent-override-*` controls **agent behavior** (AgDR-0159). Don't mix.
