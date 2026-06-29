---
id: AgDR-0005
timestamp: 2026-05-12T18:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: not-applicable
synthesis_kind: forced-synthesis
user_validated_date: 2026-05-12
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: scripts/git-hooks/agdr-conformance.ts
---

# Fifth local AgDR extension: Baseline & Deviations section

> In the context of an AgDR corpus adopting vendor-doc'd tools without declaring baseline alignment or deviations, I decided to add a required `## Baseline & Deviations` section, to achieve mechanical alignment traceability and audit-trail defensibility, accepting it's a discipline mechanism not a guarantee.

## Context

- **Paved-road existing local AgDR extensions** (per [AgDR-0001](AgDR-0001-adopt-extended-agdr.md), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 1. `language: en` field (mandatory)
 2. Blocking pre-commit conformance hook ([scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts))
 3. `license`, `license_osi`, `cost_model` frontmatter + `## Artifacts` ≥3 web-sources rule
 4. `boring_choice` enum + `boring_exception_reason` conditional + innovation token counter (WARN on > 3 `modern`)
- **The empirical observation that triggered this extension**: across 155 AgDRs many adopt tools/frameworks/standards with authoritative upstream documentation (Trivy, Hadolint, actionlint, zizmor, OVHcloud Secret Manager, Caddy, NestJS, Prisma, OpenAPI, OWASP ASVS, 12-Factor, SPDX, Conventional Commits, SemVer, RFC 9110, etc.), but the AgDR body almost never declares **whether our configuration matches the vendor's recommended baseline or where it intentionally diverges**. The "we picked X" claim implicitly suggests vendor-aligned posture, but nothing forces the author to verify or document deviations — leaving silent drift undetectable at review.
- **The sourced research finding**: no dev-friendly transverse standard exists for "config aligned with authoritative baseline + justified deviations" at the granularity needed for AgDR-scale decisions. Conceptual matches identified across two research passes:
 - **NIST SP 800-53B (Tailoring + Compensating Controls)**: strongest conceptual match — baseline → tailoring decision → documented rationale + compensating control. Vocabulary is industry-standard. Format is gov-oriented and lives inside System Security Plans (too heavy for dev tooling).
 - **CIS Benchmarks Deviation Log**: pattern-named ("deviation log") and widely practiced but no canonical template; each org rolls its own.
 - **PCI-DSS Compensating Controls Worksheet (CCW)**: formal template with named fields (Constraint, Objective, Identified Risk, Definition of Compensating Controls, Validation, Maintenance) — the closest formal template that exists, but security-scoped and PCI-specific.
 - **DISA STIG CKLB**: machine-readable XML format with per-control status (`Not_Applicable` / `Open` / `Finding Details` / `Comments`) — closest existing standardized schema for "baseline + per-item deviation annotation", but security-only and DoD-oriented.
 - **NIST OSCAL**: comprehensive JSON/YAML/XML schema covering baseline + tailoring + POA&M — most complete conceptually but very heavy.
 - **ISO 27001 Statement of Applicability**: table format (Control | Status | Justification | Owner) — wrong scope (security controls, not tool config).
 - **VEX (CSAF / OpenVEX / CycloneDX VEX)**: only lightweight standardized format with broad industry adoption, but CVE-scoped (not config-scoped).
 - **ADR / MADR / Y-statements**: no specialized "configuration decision record" sub-format; the canonical guidance ([ozimmer.ch "Any Decision Records"](https://www.ozimmer.ch/practices/2021/04/23/AnyDecisionRecords.html)) explicitly covers vendor/config decisions but provides no template structure for baseline alignment.
 - **OPA / Conftest / Sentinel waivers**: runtime exception mechanism, not documentary.
 - **Spotify Golden Path / Netflix Paved Road**: blog-post pattern; no formal "off-road" template published.
- **Vocabulary convergence**: across the matched standards the recognized terms are (in order of industry adoption): **Exception** (broadest, PCI/ISO/NIST), **Deviation** (safety-critical, FDA, aerospace, CIS Deviation Log), **Waiver** (DoD, OPA/Gatekeeper, connotes temporary/approved), **Compensating control** (PCI-specific), **Variance** (audit/construction), **Tailoring** (NIST 800-53B / ISO 26262 design-time). This AgDR adopts **Baseline + Deviation + Rationale** as the most legible and dev-portable subset.
- **Why mechanical enforcement (hook) instead of just convention**: the prior extensions ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) `language: en`, [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) license/cost/sources, [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) `boring_choice`) all demonstrated that mechanical enforcement prevents drift better than convention. Without a hook, a future AgDR can silently claim vendor-aligned posture without ever reading the vendor docs.
- **What the section does NOT guarantee** (honest scope statement):
 - It does **not** guarantee the author actually read vendor docs (a lazy `Alignment: Full` with three plausible-sounding "Verified aspects" passes the hook). It raises the cost of dishonesty (forces enumeration), not the ceiling on it.
 - It does **not** detect baseline doc drift after the `Accessed:` date (vendor changes their recommendation → our AgDR becomes silently stale). The 6-month staleness warning surfaces this on touch only.
 - It does **not** detect drift between the AgDR markdown and the actual config file in code (the AgDR says "we use HIGH severity threshold" but `trivy.yaml` says `MEDIUM`). Detecting this would require config-as-code conformance tests, out of scope for this AgDR extension.
- **Why retroactive bulk backfill of all 155 AgDRs**: per the user's stated rigor preference and existing precedent (bulk migrations in [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) for 38 AgDRs and [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) for 53 AgDRs). Marking internal-convention AgDRs as `Alignment: N/A` with explicit justification is itself a positive signal — it shows the absence of a baseline is a conscious choice, not an oversight. Selective backfill would leave silent gaps indistinguishable from missing-yet-applicable cases.
- **Build-phase context** ([feedback_agdr_build_phase_rewrite_over]): rewrite-over (direct file mutation) is acceptable during paved-road buildout; supersede chains are reserved for post-prod evolution. The 155-AgDR backfill is a rewrite-over migration, not a supersede chain.

## Standard search evidence

(Required by R43 because this AgDR is `synthesis_kind: forced-synthesis`.)

Standards examined before synthesising the Baseline & Deviations section:

- **NIST SP 800-53B Tailoring + Compensating Controls** — closest conceptual match (baseline-adopted vs tailored-with-rationale), but gov-compliance vocabulary and System Security Plan-scoped, too heavy for dev tooling.
- **CIS Benchmarks Deviation Log** — pattern-named and widely practiced but no canonical template; each org rolls its own.
- **PCI-DSS Compensating Controls Worksheet (CCW)** — formal template with named fields, but security-scoped and PCI-specific.
- **DISA STIG CKLB** — machine-readable XML format with per-control status, but security-only and DoD-oriented.
- **NIST OSCAL** — comprehensive baseline + tailoring + POA&M schema, most complete conceptually but very heavy.
- **ADR / MADR / Y-statements** — no specialised "configuration decision record" sub-format.

Verdict: no transverse standard exists at AgDR-scale for "config baseline alignment + justified deviations". Synthesis is forced; the `Baseline / Deviation / Rationale` vocabulary is borrowed from NIST 800-53B + PCI CCW + CIS Deviation Log.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Add `## Baseline & Deviations` section + enforce via existing hook (this AgDR)** | Mechanical guarantee per AgDR; industry-standard vocabulary (NIST/PCI/CIS-derived); structural pressure against lazy "we use X" claims; defensible audit trail; consistent with the prior four extensions' enforcement pattern; staleness warning prevents indefinite silent drift on `Accessed:` date | 155-AgDR backfill (~15-20h); section discipline does not guarantee alignment (lazy `Full` claims still possible); 6-month staleness threshold is heuristic; one more section per AgDR (verbosity cost) |
| Prose-only convention, no enforcement | Zero migration cost | Will drift like any unenforced convention; defeats the empirical observation that hook enforcement is what made the prior four extensions work |
| Add frontmatter `baseline_alignment: full/partial/na` field only (no body section) | Lighter; machine-queryable | Loses the table of deviations + verified aspects — drops the substantive content and keeps only the label; same lazy-claim risk without the cost of enumeration |
| Separate `DEVIATIONS.md` file per tool, referenced from AgDR | Decouples docs from AgDR snapshot; lives near config file | Splits the decision record across two files; harder to keep in sync; defeats AgDR's "single record per decision" model; only covers tools, not architecture/protocol/standard AgDRs |
| Adopt PCI Compensating Controls Worksheet verbatim | Proven formal template; reusable | Security-scoped vocabulary (Identified Risk, Compensating Control) misfits tool/framework decisions; gov-audit verbosity inappropriate for dev tooling |
| Adopt NIST OSCAL schema | Most complete conceptually; machine-readable | Massive overhead (JSON/YAML schema, control catalog model); out of proportion for paved-road AgDR scale |
| Adopt DISA STIG CKLB XML format | Machine-readable; per-item annotation | XML in markdown AgDRs is hostile to authors; STIG model presumes a fixed control catalog (vendor docs are not catalog-shaped) |
| Use VEX-style JSON format | Lightweight, standardized, broad adoption | CVE-scoped vocabulary (status: `affected` / `not_affected` / `under_investigation`) misfits configuration deviations |
| FAIL hook on `Accessed:` date older than 6 months (instead of WARN) | Stricter discipline | Too rigid — re-verification is a human judgment call, blocking on age creates churn without proportional value, mirrors WARN-not-FAIL pattern from [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) token counter |
| Selective backfill (only outils/frameworks, leave conventions untouched) | Faster | Leaves silent gaps indistinguishable from oversights; `N/A` with justification is itself signal — selective backfill loses it |
| Make the section optional (soft-recommended) | Lowest author friction | Optional = drift; consistent with the empirical lesson from prior extensions that mandatory + hook is what works |

## Decision

Chosen: **add a required `## Baseline & Deviations` section to every AgDR + enforce via the existing conformance hook + retroactive bulk backfill of all 155 pre-existing AgDRs in three opportunistic passes**, because (1) **mechanical enforcement is the only pattern that has prevented drift across the prior four extensions** ([AgDR-0001](AgDR-0001-adopt-extended-agdr.md) / [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) / [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)); convention-only options have repeatedly underperformed; (2) **a body section with enumerated `Verified aspects` + `Deviations` table** raises the cost of a dishonest `Full` claim by forcing concrete enumeration (lazy 3-item lists are visible at review even if the hook cannot verify their substance); (3) **the four-state model** (`Full` + verified aspects, `Partial` + deviations table, `N/A` + justification, plus the universal `Baseline` URL + `Accessed:` date) maps cleanly to the empirical AgDR landscape: vendor tools with full alignment, vendor tools with intentional deviations, internal conventions with no upstream baseline; (4) **vocabulary borrowed from NIST 800-53B + PCI CCW + CIS Deviation Log** keeps the AgDR dialect aligned with industry-standard compliance terminology (Baseline / Deviation / Rationale), reducing translation cost when SOC2 auditors read AgDRs; (5) **WARN-not-FAIL on staleness** mirrors the [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) token-counter pattern — soft friction at the right moment, not rigid blocking; (6) **opportunistic three-pass backfill** (outils/frameworks → architecture/patterns → internal conventions) front-loads the highest-ROI AgDRs (vendor tools where drift risk is concrete) and finishes with the easiest pass (`Alignment: N/A` + short justification) where rigor pays off mostly as audit signal; (7) **the alternatives are eliminated**: prose-only drifts; frontmatter-only drops the substance; separate file splits the record; PCI/NIST OSCAL/STIG/VEX schemas misfit the format; FAIL-on-staleness is too rigid; selective backfill leaves silent gaps; optional sections drift; (8) **trade-offs accepted**: this section is a discipline mechanism, not a conformance guarantee — config-as-code drift detection (AgDR claim vs actual config file) remains out of scope and would be a separate, heavier initiative if ever needed.

This AgDR defines the **fifth local extension to upstream AgDR**. Detailed semantics (section format, sub-field grammar, enum values, hook validation rules, staleness threshold) are captured in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) and [docs/agdr/agdr-template.md](agdr-template.md).

## Consequences

- **One new required body section** in every AgDR (existing and future): `## Baseline & Deviations`, with the following grammar:

 ```markdown
 ## Baseline & Deviations

 **Baseline:** [name of authoritative source](URL) — **Accessed:** YYYY-MM-DD
 **Alignment:** {Full | Partial | N/A}

 <!-- If Alignment: Full -->
 **Verified aspects:**
 - {aspect 1}
 - {aspect 2}
 - {aspect 3}
 -...

 <!-- If Alignment: Partial -->
 **Deviations:**

 | Aspect | Baseline recommendation | Our choice | Rationale |
 |--------|-------------------------|------------|-----------|
 |... |... |... |... |

 <!-- If Alignment: N/A -->
 **Justification:** {≥1 paragraph explaining why no authoritative baseline applies — e.g. internal naming convention, unmaintained tool with no current docs, paved-road meta/policy decision, etc.}
 ```

- **Hook updates** in [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts):
 - New rule (presence): every AgDR file must contain a `## Baseline & Deviations` heading. BLOCK on absence.
 - New rule (`Baseline:` URL): present and syntactically valid (matches `https?://...`). BLOCK on absence or malformed URL.
 - New rule (`Accessed:` date): present, ISO-8601 `YYYY-MM-DD` format, not in the future. BLOCK on absence or malformed/future date.
 - New rule (`Alignment:` enum): present and ∈ {`Full`, `Partial`, `N/A`}. BLOCK on absence or invalid value.
 - New rule (Full → enumerated `Verified aspects`): when `Alignment: Full`, a `**Verified aspects:**` list must be present with **≥3 distinct items**. BLOCK on absence or count < 3.
 - New rule (Partial → deviations table): when `Alignment: Partial`, a markdown table with header `| Aspect | Baseline recommendation | Our choice | Rationale |` must be present with ≥1 data row and no empty cells. BLOCK on absence, missing columns, or empty cells.
 - New rule (N/A → justification): when `Alignment: N/A`, a `**Justification:**` paragraph must be present with **≥20 characters of substantive text**. BLOCK on absence or too short.
 - New rule (staleness WARN): when `Accessed:` date is older than 6 months from current date, emit a WARN (not BLOCK) at commit time with the message `AgDR <id>: Baseline accessed > 6 months ago (<date>) — consider re-verification`.

- **Templates updated** ([docs/agdr/agdr-template.md](agdr-template.md), [docs/agdr/agdr-template-short.md](agdr-template-short.md)) with the new section grammar and a "Baseline & Deviations" entry added to the Field Reference table documenting the four sub-fields and the three Alignment modes.

- **Retroactive bulk backfill** of all 155 pre-existing AgDRs in three opportunistic passes:
 - **Pass 1 — Tools / frameworks with vendor docs (~30-40 AgDRs estimated)**: highest drift risk, highest ROI. Targets include AgDRs for Trivy, Hadolint, actionlint, zizmor, OVHcloud Secret Manager, Caddy, NestJS, Prisma, Vite, Vitest, Playwright, ESLint, Prettier, PostgreSQL, Docker, Docker Compose, OpenTofu, Storybook, Turborepo, etc. Each AgDR receives `Alignment: Full | Partial` with the appropriate enumeration or deviations table referencing the vendor's current production-deployment / best-practices documentation.
 - **Pass 2 — Architecture / patterns with canonical baselines (~20-30 AgDRs estimated)**: AgDRs that adopt recognized industry patterns or specifications. Targets include 12-Factor, Conventional Commits, SemVer, SPDX, OWASP ASVS, RFC-defined protocols (HTTP/OAuth/OIDC), REST/OpenAPI conventions, etc. Each receives a baseline pointer to the canonical spec + alignment status.
 - **Pass 3 — Internal conventions / no vendor baseline (~80-100 AgDRs estimated)**: meta/policy AgDRs, paved-road conventions, internal workflow decisions, and AgDRs about tools without authoritative current docs. Each receives `Alignment: N/A` + a short justification (e.g. *"Internal paved-road convention — no vendor baseline applicable"*, *"Meta/policy AgDR with no software tool"*, *"Tool unmaintained — no current authoritative documentation exists"*). Marking these explicitly as `N/A` is itself audit signal — it shows the absence of a baseline is a conscious paved-road choice, not an oversight.
 - **Hook activation order**: backfill is committed before the hook rules are flipped from advisory to BLOCK, so no AgDR is briefly non-conformant. Same atomic-migration pattern as [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) and [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md).

- **Going forward**: every new AgDR includes a `## Baseline & Deviations` section. Vendor-doc-backed decisions cite the doc URL + accessed date + alignment status. Internal conventions explicitly mark `N/A` with justification. Deviations are listed in the table at decision time, not retroactively.

- **Limits acknowledged** (and not papered over):
 - Section discipline ≠ alignment guarantee: a lazy `Alignment: Full` with three plausible-sounding `Verified aspects` passes the hook. The hook raises the cost of dishonesty, not the ceiling. Review remains the substantive quality gate.
 - Baseline doc drift after the `Accessed:` date is not detected proactively; the 6-month staleness WARN surfaces it on next touch only.
 - Drift between AgDR markdown and actual config file in code is not detected at all. Config-as-code conformance testing is out of scope for this extension and would be a separate, heavier initiative.
 - The 6-month staleness threshold is a heuristic, not evidence-based; may need calibration.

- **Re-evaluation triggers** for this extension:
 - Upstream `me2resh/agent-decision-record` adds equivalent baseline/deviation fields → drop the local extension and re-vendor.
 - The four-state model (Full / Partial / N/A) proves insufficient (e.g. a new category like "Vendor docs contradictory" or "Vendor docs absent but ecosystem convention exists") → add value.
 - Staleness threshold (6 months) proves too noisy or too lax → tighten/loosen.
 - Lazy `Full` claims become an observed failure mode at review → tighten `Verified aspects` requirements (e.g. require ≥5 items, require section-specific references like *"docs/installation §3.2"*).
 - Drift between AgDR claim and actual config file becomes a problem → consider a separate config-as-code conformance initiative (out of scope for this AgDR).

- **Migration path** if superseded: revert the hook diff (8 rules) + remove the `## Baseline & Deviations` section from all 155 AgDRs (mechanical reverse of the backfill script).

## Baseline & Deviations

**Baseline:** [None applicable](N/A) — **Accessed:** 2026-05-12
**Alignment:** N/A

**Justification:** Meta/policy AgDR creating its own local baseline standard. The sourced research (Context section) confirmed that no dev-friendly transverse standard exists for "config aligned with authoritative baseline + justified deviations" at AgDR granularity — the closest formal templates (NIST SP 800-53B tailoring, PCI Compensating Controls Worksheet, DISA STIG CKLB, NIST OSCAL) are all compliance-heavy and gov-oriented; ADR / MADR / Y-statements have no specialized variant for this. This AgDR therefore *establishes* the local baseline that subsequent AgDRs will align to (Section format, Alignment enum, Verified aspects / Deviations / Justification grammar), borrowing vocabulary (Baseline, Deviation, Rationale) from the surveyed standards rather than inventing new terms.

## Artifacts

- This AgDR
- [scripts/git-hooks/agdr-conformance.ts](../../scripts/git-hooks/agdr-conformance.ts) — conformance hook (to be extended with the 8 new rules)
- [docs/agdr/agdr-template.md](agdr-template.md) — full template (to be updated with the new section)
- [docs/agdr/agdr-template-short.md](agdr-template-short.md) — short template (to be updated)
- Predecessor extensions: [AgDR-0001](AgDR-0001-adopt-extended-agdr.md) (extensions 1+2), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (extension 3), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (extension 4)
- NIST SP 800-53B — Control Baselines (tailoring + compensating controls vocabulary): <https://csrc.nist.gov/pubs/sp/800/53/b/upd1/final> <!-- # agdr-skip-url-check -->
- DHS — Tailoring NIST 800-53 Security Controls (worked example of baseline + deviation + rationale): <https://www.dhs.gov/sites/default/files/publications/4300A-Handbook-Attachment-M-Tailoring-NIST-800-53-Security-Controls.pdf>
- CIS Benchmarks (Deviation Log practice — naming convention only, no canonical template): <https://www.cisecurity.org/cis-benchmarks>
- PCI-DSS Compensating Controls Worksheet (closest existing formal template; security-scoped): <https://www.cisecurity.org/wp-content/uploads/2020/06/Information-Security-Exception-Policy.docx>
- ISO 27001 Statement of Applicability (table-format reference; wrong scope but structurally informative): <https://secureframe.com/blog/iso-27001-statement-of-applicability>
- NIST OSCAL (comprehensive baseline + tailoring + POA&M schema; too heavy for AgDR scale): <https://pages.nist.gov/OSCAL/>
- VEX / OpenVEX (closest lightweight standardized format; CVE-scoped, not config-scoped): <https://github.com/openvex/spec>
- ADR / "Any Decision Records" canonical guidance (Olaf Zimmermann — confirms no specialized config-decision-record sub-format exists): <https://www.ozimmer.ch/practices/2021/04/23/AnyDecisionRecords.html>
- MADR template (markdown ADR format; no baseline-alignment provision): <https://adr.github.io/madr/>
- Y-statement format reference: <https://medium.com/olzzio/y-statements-10eb07b5a177>
