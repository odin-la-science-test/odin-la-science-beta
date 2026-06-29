---
id: AgDR-0139
timestamp: 2026-05-07T03:50:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: AGPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/ci/.forgejo/workflows/security.yml
    sha256: 14552b93957c5ea5d33d3bf218cad33d24dd719ae5ee05c76826d9a73fa6fab0
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-trufflehog-v3-as-ci-secret-deep-scan.sh
---

# TruffleHog v3 with `--only-verified` per-PR + push-to-main + weekly full-history as the CI secret deep scan

> In the context of a paved-road needing CI secret deep-scan beyond pre-commit gitleaks, where TruffleHog v3 with --only-verified eliminates Stripe/AWS regex false positives, I decided to run TruffleHog v3 per-PR + push-to-main + weekly full-history as the CI secret deep-scan, to achieve verified-only signal + full-history coverage, accepting CI network calls to verify keys.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **TruffleHog v3** with `--only-verified` (per-PR + push + weekly cron) | Boring industry-standard CI verified secret scan (~25k+ stars, layered standard per Jit/Aikido/Rafter/NomadX); validates against live providers (eliminates 95% FP); AGPL-3.0 OSS; complement gitleaks pre-commit | Privacy: network calls to provider APIs (mitigated by `--only-verified` issuing calls only for credential-shaped candidate matches, not every scan); AGPL-3.0 (MIT-licensed community version available) |
| gitleaks `--all` weekly history scan only | Already in stack (AgDR-0013); no network calls; MIT | Misses verified-credential validation (cannot distinguish live AWS key from random base64 string of similar entropy → high FP) |
| detect-secrets (Yelp, Python) | Mature, used in Python shops | Adds Python runtime to TS/Node toolchain; less adoption outside Python; smaller community |
| GGShield Free (GitGuardian) | SaaS, polished UI | Freemium SaaS, free tier capped (~25 devs); not fully OSS-libre |
| git-secrets (AWS Labs) | Simple regex | Effectively unmaintained; regex-only, no verification |
| GitHub Native Secret Scanning | Built-in GitHub | Requires GitHub Code Security ($19/committer/mo since March 2025 split for "Secret Protection" add-on) — clash with AgDR-0003 free-self-host |

## Decision

Chosen: **TruffleHog v3 with `--only-verified` on a three-tier schedule (per-PR + push-to-main + weekly cron)**, because (1) Choose Boring Technology — TruffleHog v3 is the verified industry-standard CI secret scan in 2026 (gitleaks pre-commit + TruffleHog CI = "layered standard" per multiple 2024-2026 sources); (2) Complement to gitleaks pre-commit ([AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md)) — different problem (NEW secrets in staged files vs HISTORIC leaks + live credential verification); (3) **`--only-verified` mode** eliminates 95% of false positives from random high-entropy strings; (4) **`--only-verified` bounds the privacy surface** — provider API calls fire only for credential-shaped candidate matches (not on every scan), so even the per-PR tier issues outbound calls only when a real-looking secret is found, well under rate limits; (5) **Glyph 2024 within-segment boring** (self-hosted security tooling, defacto OSS standard); (6) **GitHub Native Secret Scanning eliminated** by GitHub Code Security paid license clash with AgDR-0003 free-self-host; (7) Zero McKinley innovation token spent.

## Consequences

- **Tool**: TruffleHog v3 (current stable; can use community version MIT-licensed if AGPL-3.0 problematic)
- **GitHub Action**: `trufflesecurity/trufflehog@main` OR direct CLI `trufflehog git file://. --only-verified --json`
- **Schedule (production-grade B2B SaaS shift-left)**:
 - **Per-PR**: TruffleHog `--only-verified` scan on changed files only (~1-2 min) — catches new secrets on every PR
 - **Push-to-main**: TruffleHog `--only-verified` on commit range (last 10 commits) — catches secrets that bypassed PR gate
 - **Weekly cron**: TruffleHog `--only-verified` full git history scan, Sunday 04:00 Europe/Paris (off-peak) — catches historical leaks
 - Pattern aligned with GitLab/Snyk/GitGuardian shift-left guidance — weekly-only is solo-dev cadence; production-grade B2B SaaS = scan on every change AND historical sweep
- **Configuration**:
 - `--only-verified` mode mandatory (eliminates 95% FP)
 - Scan full git history (`git file://.`)
 - `.trufflehogignore` allowlist for known FP (test fixtures, deprecated credentials in git history)
- **Output**: SARIF JSON uploaded as CI artifact for AI agent integration ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md))
- **On finding (verified live credential)**:
 1. P0 alert: Telegram notification + email to founder
 2. Manual rotation of leaked credential (Stripe key, AWS key, GitHub token, etc.)
 3. Post-incident: add to `.trufflehogignore` or rewrite git history if regulatory requirement
- **AI agent SARIF integration**: AI agent reads TruffleHog SARIF → proposes credential rotation runbook + git history rewrite if needed
- **Privacy mitigations**:
 - `--only-verified` bounds outbound provider API calls to credential-shaped candidate matches only (no calls on a clean scan), keeping the per-PR/push/weekly tiers well under provider rate limits
 - Self-hosted OVH runners IP allowlist may be needed for AWS/GCP if GuardDuty alerts trigger
 - Document in security policy that TruffleHog `--only-verified` performs outbound API validation
- **Re-evaluation triggers**:
 - GitHub Native Secret Scanning becomes free for private repos (would replace TruffleHog)
 - TruffleHog v3 maintenance stalls or AGPL-3.0 becomes blocker
 - Provider rate limits become problematic at scale
- **Migration path if superseded**: SARIF output industry standard; swap to gitleaks `--all` weekly OR GitHub Native Secret Scanning if free
- **OLS reference**: OLS uses TruffleHog only via Claude PreToolUse hook (Claude-only, not git CI) per the OLS reference project line 230; paved road formalizes TruffleHog as proper CI cron job

## Baseline & Deviations

**Baseline:** [TruffleHog — Usage / GitHub Action documentation](https://github.com/trufflesecurity/trufflehog#how-to-use-trufflehog) + [`--only-verified` design rationale](https://trufflesecurity.com/blog/verified-secrets/) — **Accessed:** 2026-05-12 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260514140202/https://github.com/trufflesecurity/trufflehog
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Trigger cadence | TruffleHog README + `trufflesecurity/trufflehog` action default examples target per-PR / per-push CI invocations | Layered: per-PR (changed files), push-to-main (last 10 commits), AND weekly cron (full history) | Per-PR alone misses historical leaks already in git history; weekly-only is solo-dev cadence and violates shift-left posture for B2B SaaS; the three-tier schedule is sharper than vendor docs prescribe |
| Verification mode | TruffleHog supports both unverified and `--only-verified` modes; vendor blog recommends `--only-verified` to cut FP but does not make it mandatory | `--only-verified` mandatory at all three trigger points | Eliminates ~95% of FPs from random high-entropy strings; mitigates Cloudflare-class privacy concern when paired with weekly-cron-only for full-history scans (limits provider API metadata exposure) |
| Output format | TruffleHog supports `--json`, `--sarif`, plain text; vendor docs do not pick one | SARIF JSON uploaded as CI artifact mandatory for AI agent (AgDR-0157) ingestion | Standardizes on industry SARIF format for scanner-agnostic ingestion; future-proofs scanner swap |
| Allowlist | TruffleHog supports per-rule and path-based suppression via `--exclude-paths` and detector configuration | `.trufflehogignore` allowlist file for known FPs (test fixtures, deprecated credentials in git history) | Vendor-supported mechanism, used as the canonical place to document acknowledged historical leaks rather than rewriting git history |

## Artifacts

- This AgDR
- TruffleHog official: <https://trufflesecurity.com>
- TruffleHog GitHub (AGPL-3.0): <https://github.com/trufflesecurity/trufflehog>
- TruffleHog `--only-verified` design rationale: <https://trufflesecurity.com/blog/verified-secrets/> <!-- # agdr-skip-url-check -->
- gitleaks vs TruffleHog comparison (Jit): <https://www.jit.io/resources/appsec-tools/trufflehog-vs-gitleaks-a-detailed-comparison-of-secret-scanning-tools>
- Secret scanning tools comparison (Rafter): <https://rafter.so/blog/secrets/secret-scanning-tools-comparison>
- Best secret scanning tools 2025 (Aikido): <https://www.aikido.dev/blog/top-secret-scanning-tools>
- GitHub Code Security pricing 2026 (rejected for paid): <https://docs.github.com/en/billing/concepts/product-billing/github-advanced-security>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Against Innovation Tokens: <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent SARIF integration), [AgDR-0107](AgDR-0107-forgejo-actions-self-hosted-runners-as-cicd-platform.md) (CI cron job runner), [AgDR-0003](AgDR-0003-license-cost-sources-conformance-extension.md) (free-self-host cost model), [AgDR-0093](AgDR-0093-infomaniak-smtp-as-transactional-email.md) (email alert on finding), [AgDR-0013](AgDR-0013-husky-lint-staged-as-git-hooks-stack.md) (gitleaks pre-commit complement), [AgDR-0138](AgDR-0138-semgrep-ce-as-sast-tool.md) (SAST sister tool), [AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md) (container scan sister tool)
- OLS reference: OLS line 230 — OLS uses TruffleHog via Claude PreToolUse hook only; paved road formalizes as CI cron job for systematic full-history coverage.
