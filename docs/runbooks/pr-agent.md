---
title: 'PR-Agent (AI PR review)'
description: 'PR-Agent OSS as a warn-only AI reviewer, per AgDR-0175.'
last_updated: '2026-05-29'
audience: 'operator'
status: 'published'
agdr_refs: ['AgDR-0175']
---

# PR-Agent (AI PR review)

PR-Agent (OSS) runs as a **warn-only** AI reviewer on pull requests (AgDR-0175),
wired in `.forgejo/workflows/pr-agent.yml`.

## Operating

- Triggers on PR open/update; posts advisory review comments — it **never blocks** merge.
- LLM access goes through the LiteLLM proxy (AgDR-0174); the API key is a CI secret → `[PO/vault]`.
- Tune behaviour in the PR-Agent config; keep it warn-only to avoid CI friction.
