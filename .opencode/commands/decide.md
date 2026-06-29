---
description: Enforces structured decision-making by creating Agent Decision Records (AgDR). Use when comparing libraries, choosing patterns, making architecture choices, or any "should I use X or Y" moment.
agent: build
---

Run the **decide** procedure on the topic supplied by the user.

Follow the [decide skill](../skills/decide/SKILL.md) in full. Do not skip the eight process steps. The skill body is the canonical source — its rules (especially rule 8, English-only body) and the AgDR frontmatter template are authoritative.

The skill is vendored from [me2resh/agent-decision-record](https://github.com/me2resh/agent-decision-record) at commit `3186bc9` (2026-02-08) with the local extensions tracked in [AgDR-0001](../../docs/agdr/AgDR-0001-adopt-extended-agdr.md).
