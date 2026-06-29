---
id: AgDR-0172
timestamp: 2026-05-13T20:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/opencode.json
    sha256: af6e76924e073fc425c8ea29af6517dff61290040a757b65e9c822534bdcc4e4
---

# MCP servers baseline: Context7 as the only paved-road default, Tier-B opt-in catalogue, Sequential Thinking rejected

> In the context of an OpenCode paved-road where MCP server proliferation risks tool-output bloat and prompt-injection surface, I decided a baseline of Context7 as the only default MCP server + a Tier-B opt-in catalogue, to achieve baseline MCP discipline with opt-in expansion, accepting that some teams will want broader defaults.

## Context

- [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md) decided **how** MCP servers are declared and verified (pin discipline + AIBOM completeness fitness function) but explicitly left **which** servers to ship as a follow-up — `templates/opencode.json` ships with `"mcp": {}` empty, "ready for consumer-project additions".
- The MCP ecosystem in 2025-2026 has grown into hundreds of servers across registries (Anthropic official registry at <https://registry.modelcontextprotocol.io/>, Smithery at <https://smithery.ai/>, the `modelcontextprotocol/servers` reference set). A team-curated short-list is required so consumer projects don't re-litigate the catalogue per repo.
- Each MCP server is a separate trust boundary: process execution (when `command`-launched via `npx` / `pnpm dlx` / `bunx`), credential surface (when carrying API tokens), and prompt-injection vector (when fetched content reaches the agent). [MITRE ATLAS AML.T0110](https://atlas.mitre.org/techniques/AML.T0110/) *AI Agent Tool Poisoning* is the documented attack pattern. The architectural defence is **minimal default set** + pin discipline + AIBOM (the latter two already covered by AgDR-0165). <!-- # agdr-skip-url-check -->
- [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) rule 2 *fetch-before-cite* mandates that the agent fetches canonical docs rather than rely on training memory when referencing external API / library / version / function signature. The current realisation is generic `webfetch` (allowed per AgDR-0162). For library API docs specifically, Context7 is a strictly stronger primitive: curated, version-pinned-per-lib, lower hallucination surface than scraping random doc URLs.
- The paved-road bar for "ship as default in every consumer project" must be high because every default expands the ATLAS AML.T0110 surface across every consumer project regardless of whether that project needs it. A useful but context-specific MCP (e.g. Grafana MCP for ops/SRE workflow, Playwright MCP for E2E test authoring, Postgres MCP Pro for query-plan debug) belongs in a documented Tier-B opt-in, NOT in the Tier-A default.

### Tier-A bar (the four criteria a Tier-A candidate must pass simultaneously)

1. **Read-only surface** — no write capability against external systems. Eliminates the data-exfil / system-mutation arm of ATLAS AML.T0086 / AML.T0110.
2. **Cross-cutting applicability** — useful to every consumer project regardless of feature focus, not scoped to a specific subsystem (ops, E2E, DB, marketing).
3. **Daily workflow frequency** — relevant in routine coding sessions, not episodic (incident response, release, audit).
4. **Top adoption signal** — listed in Anthropic's official MCP registry OR ≥10k GitHub stars OR ≥3 documented enterprise adopters with active maintenance (commits in last 60 days).

Only **Context7** passes all four (per scout 2026-05-13).

## Options Considered

| Option | Pros | Cons |
|---|---|---|
| **(c) Tier-A=Context7 + Tier-B opt-in catalogue + Tier-C rejection (chosen)** | Minimal ATLAS AML.T0110 default surface; Context7 strictly upgrades AgDR-0160 rule 2 for lib docs; Tier-B catalogue documents the considered shortlist so consumer projects don't re-litigate; methodology section enables continuous re-eval without new AgDR | Tier-A/B/C split is a curation responsibility (must be maintained as ecosystem evolves); soft Context7-preferred rule is behavioural-only (no fitness function) |
| (a) `mcp: {}` empty, no catalogue, no recommendation | Zero ceremony; lowest default surface | Wastes the AgDR-0160 rule 2 strengthening Context7 offers; every consumer project re-discovers the catalogue independently; inconsistent paved-road posture |
| (b) Broad opinionated default (Grafana / Playwright / Postgres / GitHub / Forgejo / Semgrep / Sequential Thinking shipped) | Maximal convenience out-of-the-box | Inflates ATLAS AML.T0110 across every consumer project regardless of need; violates the *minimal-default* principle of AgDR-0162; creates AIBOM noise on consumer projects that don't use those subsystems |
| Tier A = Context7 + Grafana MCP | Aligns with the obs stack (AgDR-0123/0124/0125/0127/0129) | Grafana MCP has write surface (dashboards/alerts) — fails Tier-A criterion 1; episodic ops use — fails criterion 3; remains better as documented Tier-B opt-in |
| Per-MCP one-AgDR-each (8 separate records) | Maximum atomicity | Over-formalisation; the catalogue *is* the decision; per `feedback_methodology_agdr_for_fast_changing_landscapes` the right shape is one methodology AgDR with a decision log |

## Decision — the catalogue

Adopted because the Y-statement above ties the Tier-A bar to the four documented criteria, the Tier-B catalogue is the boring industry-curated short-list (sources below), and Sequential Thinking is documented-redundant given OpenCode's native Plan/Build agent split.

### Tier A — shipped in `templates/opencode.json` (paved-road default)

| MCP | Pin | License | Adoption signal qualifying it | Stack mapping |
|---|---|---|---|---|
| **Context7** (`@upstash/context7-mcp`) | `@2.2.5` | MIT | Anthropic registry, ≥10k★, Upstash-maintained, top Smithery usage | Cross-cutting — Prisma ([AgDR-0084](AgDR-0084-prisma-as-the-orm.md)), NestJS ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md)), React Router 7 ([AgDR-0044](AgDR-0044-react-router-7-as-client-router.md)), TanStack Query ([AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md)), shadcn/ui ([AgDR-0047](AgDR-0047-shadcn-ui-base-ui-as-component-pattern.md)), Tailwind ([AgDR-0042](AgDR-0042-tailwind-as-css-framework.md)), Astro Starlight ([AgDR-0145](AgDR-0145-astro-starlight-as-external-product-docs-stack.md)), ~150 paved-road libs total |

Concrete entry in `templates/opencode.json`:

```json
"mcp": {
 "context7": {
 "type": "local",
 "command": ["npx", "-y", "@upstash/context7-mcp@2.2.5"],
 "enabled": true
 }
}
```

### Tier B — documented opt-in (NOT shipped by default; consumer projects activate per-slot)

| MCP | Slot condition | License | Notes |
|---|---|---|---|
| **Grafana MCP** ([grafana/mcp-grafana](https://github.com/grafana/mcp-grafana)) | Ops/SRE workflow active (incident triage, SLO debug) | Apache-2.0 | Vendor-official; aligned [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) / [0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) / [0125](AgDR-0125-loki-as-logs-aggregator.md) / [0127](AgDR-0127-tempo-as-tracing-backend.md) / [0129](AgDR-0129-opentelemetry-sdk-setup-via-alloy.md). Read-only on data; write capability on dashboards/alerts — scope the service-account token. |
| **Playwright MCP** ([microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)) | Live-browser verification skills (browser-test / ux-sweep class) + authoring or debugging E2E flows | Apache-2.0 | Microsoft-maintained, ~34k★, latest `0.0.76` (2026-06-10). Aligned [AgDR-0115](AgDR-0115-playwright-as-e2e-test-framework.md). Full activation profile (pin, session model, security flags, artifacts) below — the convention is binding when activated. |
| **Postgres MCP Pro** ([crystaldba/postgres-mcp](https://github.com/crystaldba/postgres-mcp)) | DB introspection / query-plan debug, dev-local only | Apache-2.0 | Aligned [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md) / [0084](AgDR-0084-prisma-as-the-orm.md). **MUST launch in Restricted Mode** (read-only + resource caps) — addresses MITRE ATLAS AML.T0086 residual via the documented mode, not via blind trust. Never wire to prod credentials. |
| **Semgrep MCP** ([semgrep/mcp](https://github.com/semgrep/mcp)) | Inline security-scan during code review loops | MIT (wrapper — verify before adoption) | Aligned [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md). CI Semgrep already covers the main path; MCP is for interactive review augmentation. |
| **GitHub MCP** ([github/github-mcp-server](https://github.com/github/github-mcp-server)) | Project interacts with upstream GitHub (OSS deps, mirror repos) | MIT | NOT the canonical VCS path — paved-road VCS is Forgejo ([AgDR-0012](AgDR-0012-forgejo-self-hosted-on-ovh-as-vcs-hosting.md)). Relevant only for upstream interaction; do NOT use for paved-road project PRs/issues. |
| **Forgejo MCP** ([goern/forgejo-mcp](https://codeberg.org/goern/forgejo-mcp)) | Need to drive Forgejo PRs/issues from the agent | (verify before adoption) | **Trip wire — adopt only after**: bus factor improves (currently 1 maintainer), OR adoption signal crosses ≥1k★ / ≥3 enterprise adopters, OR a Forgejo-org-maintained implementation ships. Until then, use `gh`-equivalent (`tea` / `forgejo` CLI) via `bash`. |

#### Playwright MCP activation profile (binding when the Tier-B slot is activated)

All flags re-verified 2026-06-12 against `@playwright/mcp@0.0.76` (README is auto-generated from code via `update-readme.js`; long-form docs live at <https://playwright.dev/mcp/introduction>, not in the repo). The project iterates at a `0.0.x` cadence and **renames/removes flags between patch releases** (`--save-trace` was removed in favour of devtools tracing tools; standalone `--vision` became `--caps=vision`) — re-verify flag names against the README + `config.d.ts` on every pin rotation.

- **Pin:** `@playwright/mcp@0.0.76` exact (AgDR-0165 AIBOM fitness hard-fails floating versions). Rotation = decision-log entry here, no new AgDR.
- **Artifacts:** `--output-dir .playwright-mcp` (gitignored in `templates/monorepo-base/.gitignore`) so screenshots / console dumps / session artifacts never scatter at repo root; add `--save-session` to persist the MCP session for post-mortem. Traces and video are **devtools-capability tools** (`browser_start_tracing` / `browser_stop_tracing`, `--save-video <size>`), inspectable with `npx playwright show-trace` — the old `--save-trace` flag no longer exists.
- **Session model:** the default is a **persistent profile with a one-instance-per-profile lock** — two concurrent sessions on the default profile collide. Verification skills and any parallel route-batch workers MUST launch with `--isolated`, seeding auth via `--storage-state=<role>.json` (Playwright storage-state format) — one role = one storage-state file, one worker = one isolated session. Headed is the MCP default (the **opposite** of `playwright test`): pass `--headless` on display-less runners.
- **Security (the prompt-injection surface of [AgDR-0161](AgDR-0161-adversarial-input-discipline.md)):** a driven page is fetched untrusted content. Pin `--allowed-origins` to the app under test plus required CDNs; keep `--allow-unrestricted-file-access` off (workspace-roots-scoped by default); pass test credentials via `--secrets <dotenv-file>` (values masked from the model — never in the prompt, per AgDR-0163); enable only needed capabilities via `--caps` (`vision` / `pdf` / `devtools` off by default — smaller tool schema, fewer hallucinated calls). `browser_run_code` is RCE-equivalent in the server process and bypasses origin filtering; the vendor states origin lists "do not serve as a security boundary" — containment comes from the sandboxed execution context, not from flags.
- **Reference command form:** `["npx","-y","@playwright/mcp@0.0.76","--isolated","--storage-state",".playwright-mcp/auth-<role>.json","--output-dir",".playwright-mcp","--allowed-origins","<app-origin>;<cdn-origins>","--secrets",".env.test"]` (+ `--headless` on runners).

### Tier C — rejected for paved-road default (and rejected for Tier-B opt-in)

| MCP | Reason for rejection |
|---|---|
| **Sequential Thinking** ([modelcontextprotocol/servers/sequentialthinking](https://github.com/modelcontextprotocol/servers/tree/main/src/sequentialthinking)) | Orthogonal to OpenCode native Plan/Build agent split — Plan = permission-restricted primary agent (safety gate), Sequential Thinking = structured chain-of-thought wrapper (thought-tree with branching). Documented marginal value 2024-2026 has shrunk versus frontier-model interleaved-thinking native capability. Context-bloat cost outweighs branching-artifact benefit for B2B SaaS production-grade default. Allow as opt-in per individual contributor's personal `~/.config/opencode/opencode.json` if a specific case (stuck debug / small local model exec) warrants it — paved-road project default = NOT shipped, NOT in Tier B. |
| **Filesystem / generic Git / shell MCPs** | Duplicate OpenCode native tools (Read/Glob/Grep/Edit/Bash). No incremental value, only surface. |
| **Database MCPs without read-only mode** | MITRE ATLAS AML.T0086 surface unmitigated. Postgres MCP Pro is the carve-out *because* it documents Restricted Mode. |
| **Search MCPs requiring non-paved-road SaaS accounts (Exa, Tavily, Brave Search)** | Out of scope of this AgDR — defer to a separate web-search-augmentation AgDR if/when needed; do not bundle here. |
| **Prisma MCP (prisma/mcp)** | Primary purpose is managing Prisma's hosted SaaS (Prisma Postgres); the value prop is non-paved-road provider. AgDR-0084 + AgDR-0083 use self-hosted Postgres. |

### How to use — Context7-preferred soft rule (behavioural, anchored in AgDR-0160 rule 2)

[AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md) rule 2 *fetch-before-cite* mandates that the agent fetch canonical documentation when referencing external API / library / version / function signature. This AgDR refines the realisation:

- **When the target is a library or framework API** (Prisma, NestJS, React Router, TanStack Query, shadcn/ui, Tailwind, Astro Starlight, etc.): **prefer Context7** over generic `webfetch`. Context7 returns curated, version-pinned-per-lib content with lower hallucination surface.
- **When Context7 does not cover the target** (long-tail library, project-internal doc, blog post, RFC, OWASP / NIST / MITRE specification): fall back to `webfetch` per the existing AgDR-0162 allow.
- **The rule is behavioural and CANNOT be mechanically enforced** — no fitness function can distinguish "agent used Context7" from "agent used webfetch". Compliance is reinforced via PR-review ([AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md)) and via the AGENTS.md refinement shipped alongside this AgDR.

### Methodology — continuous re-eval without new AgDR

Per `feedback_methodology_agdr_for_fast_changing_landscapes`, AI tooling decisions point to trusted sources and update picks in-place rather than litigate the catalogue every cycle.

**Trusted sources for MCP server adoption / maturity signal**:

1. **Anthropic official MCP registry** — <https://registry.modelcontextprotocol.io/>
2. **modelcontextprotocol/servers reference set** — <https://github.com/modelcontextprotocol/servers>
3. **Smithery** (community-curated index) — <https://smithery.ai/>
4. **Awesome MCP Servers** — <https://github.com/punkpeye/awesome-mcp-servers>

**How to apply**:

1. Identify a candidate MCP server tied to a paved-road slot (vendor-official preferred).
2. Verify against the Tier-A bar (read-only + cross-cutting + daily + top adoption). If all four pass → promote to Tier A and edit `templates/opencode.json` + this AgDR's decision log.
3. Otherwise verify against Tier-B criteria (slot-conditional + OSI license + active maintenance) → add row to Tier-B table in this AgDR.
4. Otherwise document in Tier-C with reason.
5. Update this AgDR's decision log in-place with date + sources consulted + change. Re-generate `sbom/aibom.cdx.json` per AgDR-0165.

**No new AgDR is required** for any of: rotating a Tier-A pin (e.g. Context7 `2.2.5` → `2.3.0`), promoting a Tier-B candidate to Tier A, adding a Tier-B candidate, demoting a Tier-A to Tier B/C, or recording a Tier-C rejection. A separate AgDR would be needed only to change the *Tier-A bar itself* or to abandon the tier framework.

### Decision log

Re-applied event-driven (Context7 version pin rotation per AgDR-0110 Renovate; new MCP candidate surfacing on a trusted source; license / governance change on an existing entry; Forgejo MCP consolidation trip wire firing).

| Date | Event | Resulting change |
|------|-------|------------------|
| 2026-05-13 | First application: scout of MCP ecosystem against Tier-A bar | Tier A = Context7 only (`@upstash/context7-mcp@2.2.5`); Tier B = Grafana / Playwright / Postgres MCP Pro / Semgrep / GitHub / Forgejo MCP documented opt-in; Tier C = Sequential Thinking rejected; Context7-preferred soft rule added to AGENTS.md |
| 2026-06-04 | Playwright MCP artifact scatter observed on OLS (browser-test screenshots written as un-ignored `*.png` at repo root) | Tier-B Playwright row: document the `--output-dir .playwright-mcp` activation convention so screenshots/console/traces land in the already-gitignored `.playwright-mcp/` dir. Generic convention lifted to spr per AgDR-0223 (no consumer-local drift). |
| 2026-06-12 | Playwright corpus audit (OLS): Tier-B row had no pin, no session model, no security flags; meanwhile upstream removed `--save-trace` and moved vision to `--caps=vision` | Tier-B Playwright row expanded into a binding activation profile: pin `@playwright/mcp@0.0.76`, `--isolated` + `--storage-state` per role (one worker = one isolated session), `--allowed-origins` + `--secrets` + minimal `--caps` (AgDR-0161/0163 surface), artifacts via `--output-dir` + `--save-session`, traces/video via devtools-cap tools. Flag-churn warning documented (re-verify on every rotation). |

## Consequences

- `templates/opencode.json` now ships with Context7 pinned in the `mcp` block. Every consumer project scaffolded from the paved road inherits Context7 by default. Adding Tier-B servers requires explicit consumer-project edit to `opencode.json` (respecting AgDR-0165 pin discipline).
- AGENTS.md gains a sub-bullet under behavioural guardrails rule 2 *fetch-before-cite* documenting the Context7-preferred soft rule, cross-linked to this AgDR.
- The AIBOM completeness fitness function ([AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md)) hard-fails on any consumer-project `mcp.<name>` that uses a floating version (`latest`, `*`, `^`, `~`, untagged). Tier-B candidates inherit this discipline automatically when activated.
- AgDR-0162 permission baseline `verification_config_sha256` is updated to reflect the new `templates/opencode.json` content (mechanical R30 maintenance — the permission posture itself is unchanged).
- AgDR-0165 AIBOM fitness `verification_config_sha256` is updated similarly. The pin discipline rules themselves are unchanged.
- Tier-B catalogue is non-binding — consumer projects can adopt MCP servers outside this table; the AgDR records the *curated* shortlist, not an exhaustive allowlist.

### Trip wires

- **Reopen** if Forgejo MCP consolidation crosses the adoption threshold (≥1k★ on a single fork, OR ≥3 enterprise adopters, OR Forgejo-org-maintained release) — promote from Tier B to documented-default for Forgejo-only consumer projects.
- **Reopen** if a NEW MCP candidate surfaces that passes all four Tier-A criteria — promote to Tier A and update `templates/opencode.json`.
- **Reopen** if Sequential Thinking ecosystem signal changes materially (e.g. native OpenCode integration removes the redundancy concern) — re-evaluate Tier C.
- **Reopen** if Anthropic introduces signature verification / provenance attestation for MCP servers at scale — extend AgDR-0165 fitness to verify Context7 + any Tier-B activated MCPs are signed (currently deferred per AgDR-0165 trip wire).
- **Reopen** if the OpenCode JSON schema introduces a per-MCP allowlist / capability-grant mechanism — incorporate into the catalogue shape.

### Token budget

McKinley innovation tokens spent: **0**. Context7 is the boring read-only doc-fetch MCP with the strongest 2026 adoption signal (Anthropic registry + ≥10k★ + Upstash maintenance). The Tier-A/B/C catalogue framework itself is a curation discipline applied to existing trusted sources — no new infrastructure, no new boundary token, no new vendor relationship.

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-13
**Alignment:** N/A

**Justification:** Methodology AgDR that curates a paved-road shortlist from the existing MCP ecosystem (Anthropic registry + Smithery + modelcontextprotocol/servers) rather than configuring a tool with a vendor baseline. There is no upstream "which MCP servers should a paved road ship by default" specification to align against — the very purpose of this AgDR is to record the team-curated tiering. The Tier-A bar (4 criteria) is the discipline; the catalogue is the output of applying that discipline against the trusted sources at the timestamp above. The Context7 entry itself aligns with the OpenCode JSON schema verbatim per <https://opencode.ai/config.json> (`mcp.<name>` with `type: "local"` + `command[]`), and with AgDR-0165 pin discipline (`@x.y.z` exact version).

## Artifacts

- [templates/opencode.json](../../templates/opencode.json) — declares Context7 pinned `@2.2.5` in `mcp.context7` (Tier-1 verification config)
- [templates/AGENTS.md](../../templates/AGENTS.md) — Context7-preferred soft rule sub-bullet under behavioural guardrails rule 2

External sources:

- Anthropic official MCP registry: <https://registry.modelcontextprotocol.io/>
- modelcontextprotocol/servers reference set: <https://github.com/modelcontextprotocol/servers>
- Smithery community index: <https://smithery.ai/>
- Awesome MCP Servers: <https://github.com/punkpeye/awesome-mcp-servers>
- Context7 npm package: <https://www.npmjs.com/package/@upstash/context7-mcp>
- Context7 GitHub repo: <https://github.com/upstash/context7>
- OpenCode JSON schema (`mcp.<name>` shape): <https://opencode.ai/config.json>
- OpenCode MCP servers documentation: <https://opencode.ai/docs/mcp-servers/>
- MITRE ATLAS AML.T0110 AI Agent Tool Poisoning: <https://atlas.mitre.org/techniques/AML.T0110/> <!-- # agdr-skip-url-check -->
- MITRE ATLAS AML.T0086 Exfiltration via AI Agent Tool Invocation: <https://atlas.mitre.org/techniques/AML.T0086/> <!-- # agdr-skip-url-check -->
- Grafana MCP (Tier-B reference): <https://github.com/grafana/mcp-grafana>
- Playwright MCP (Tier-B reference): <https://github.com/microsoft/playwright-mcp>
- Playwright MCP long-form docs (canonical, replaces the repo README for operator guidance): <https://playwright.dev/mcp/introduction>
- Playwright MCP npm package (pin source): <https://www.npmjs.com/package/@playwright/mcp>
- Postgres MCP Pro (Tier-B reference): <https://github.com/crystaldba/postgres-mcp>
- Semgrep MCP (Tier-B reference): <https://github.com/semgrep/mcp>
- GitHub MCP server (Tier-B reference): <https://github.com/github/github-mcp-server>
- Forgejo MCP (Tier-B trip-wire reference): <https://codeberg.org/goern/forgejo-mcp>
- Sequential Thinking MCP (Tier-C rejected reference): <https://github.com/modelcontextprotocol/servers/tree/main/src/sequentialthinking>
- Cross-references: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md), [AgDR-0173](AgDR-0173-trusted-sources-for-llm-evaluation.md), [AgDR-0158](AgDR-0158-agents-md-as-canonical-agent-config-entrypoint.md), [AgDR-0159](AgDR-0159-agents-md-authoring-discipline.md), [AgDR-0160](AgDR-0160-llm-behavioural-guardrails-baseline.md), [AgDR-0162](AgDR-0162-ai-agent-tool-permission-baseline.md), [AgDR-0165](AgDR-0165-aibom-mcp-plugin-model-provenance.md), [AgDR-0175](AgDR-0175-pr-agent-oss-as-ai-pr-reviewer-with-warn-only-default.md).
