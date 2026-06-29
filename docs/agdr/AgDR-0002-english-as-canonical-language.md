---
id: AgDR-0002
timestamp: 2026-05-05T12:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: meta-policy
user_validated_date: 2026-05-05
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# English as the canonical language for all produced artifacts

> In the context of a paved-road authored by a French-speaking developer collaborating with AI agents, I decided every produced versioned artifact is English while chats remain free, to achieve toolchain alignment with the English-first code ecosystem and open-source readiness, accepting a small cognitive cost for the author.

## Context

- Paved road may be open-sourced or shared with non-French speakers eventually.
- The code ecosystem (libraries, error messages, framework docs, Stack Overflow, GitHub) is English-first.
- The author thinks and communicates in French; the AI agent supports both languages without friction.
- Mixing languages across files breeds inconsistency (which artifact in which language?) and degrades searchability.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| All artifacts in French | Native authoring comfort | Misaligned with code ecosystem; impossible to share externally; mixed identifiers/comments look amateurish |
| All artifacts in English | Single canonical language; ecosystem-aligned; OSS-ready; no per-artifact decision | Slight cognitive cost when author thinks in French |
| Mixed: French docs, English code | Best authoring comfort for docs | Two languages in repo; per-artifact decisions; readers must context-switch |
| French internal, English public-facing | Clean separation | Brittle boundary; "internal" leaks; double-maintenance when something becomes public |

## Decision

Chosen: **All artifacts in English**, because a single canonical language eliminates per-artifact decisions, aligns with the universally-English code ecosystem, keeps the repo OSS-ready by default, and removes the brittle internal/external boundary. The cognitive cost for a French-speaking author is small and offset by the AI agent which fluently produces English on demand. Crucially, this rule applies only to *artifacts*: chat conversations between user and agent remain free in any language because they are not versioned outputs and have no consumers beyond the two participants.

## Consequences

- All code identifiers, comments, docstrings, README files, AgDRs, commit messages, branch names, issue/PR titles and bodies are written in English.
- The author keeps writing prompts in French freely; the agent produces English artifacts from them without asking.
- No new automation: AgDR already enforces `language: en` mechanically via the conformance hook from [AgDR-0001](AgDR-0001-adopt-extended-agdr.md); other artifact types rely on convention only because language linters are too noisy for the value.
- When the agent encounters legacy non-English content during edits, it migrates the touched lines to English opportunistically, without scope-creeping into mass translation passes.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Internal paved-road convention with no vendor or canonical-spec baseline. The decision selects a language for paved-road artifacts (code, comments, docs, AgDRs, commit messages, branch names) — a project-level policy choice with no upstream authority to align against. The cited references (Linux kernel coding style "English-only convention", GitHub OSS guidance on English READMEs, ISO 639-1 language codes for the `en` identifier) are *industry conventions* and *encoding standards*, not configurations of a tool to align with. The closest "baseline" is the ecosystem's de-facto English-by-default norm, which we follow trivially; there are no settings to align, no deviations possible.

## Artifacts

- This AgDR
- Mechanical enforcement for AgDRs: [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) rule 4 (`language: en`)
- Conventional Commits specification (English-by-convention for code artifacts): <https://www.conventionalcommits.org/en/v1.0.0/>
- ISO 639-1 language codes (`en` reference): <https://www.iso.org/iso-639-language-code>
- Linux kernel coding style — English-only convention for code/comments: <https://www.kernel.org/doc/html/latest/process/coding-style.html>
- GitHub OSS guidance on writing English READMEs and docs: <https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github>
