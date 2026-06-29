---
id: AgDR-0017
timestamp: 2026-05-09T20:15:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: BSD-3-Clause
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/forgejo/repo-governance.tf
    sha256: 04802f7e2bf2f42d956dd41189018b9f5b606c1725ebf34874162baf57fa1d9b
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-ssh-commit-signing-as-canonical.sh
---

# SSH commit signing (`gpg.format=ssh`) as canonical for all commits — GPG legacy / Sigstore gitsign (no forge-native Verified badge) / no-signing rejected; trip wire to gitsign hybrid when sigstore/gitsign#40 resolves

> In the context of a Git paved-road needing commit signing for supply-chain integrity, where SSH commit signing is default with simpler key management than GPG, I decided SSH commit signing as signing mechanism, to achieve verifiable commit authorship without GPG ceremony, accepting SSH-format signature uniqueness vs traditional GPG ecosystem.

## Options Considered

| Option | License | Key mgmt | Forge Verified | SLSA L3 fit | Verdict |
|--------|---------|----------|-----------------|-------------|---------|
| **SSH signing (`gpg.format=ssh`)** | OpenSSH BSD | Reuses existing forge SSH auth key; single signing-key upload | ✅ Native | OK (long-lived; hardware-back via Secure Enclave / Yubikey / 1Password) | **Boring 2026 default** |
| GPG signing (`gpg.format=openpgp`) | GPL | Heavy — ceremony, expiry, agent, multi-machine sync | ✅ Native | OK same caveat | Legacy 2026; rejected for greenfield |
| Sigstore `gitsign` (OIDC keyless) | Apache-2.0 | Keyless ephemeral cert; OIDC-bound | **❌ Issue #40 still open as of May 2026** | Excellent (Rekor transparency log) | Rejected as default — no Verified badge dealbreaker |
| No signing + branch protection | free | None | n/a | Fails (no commit author authenticity) | Rejected — clash AgDR-0131 + AgDR-0134 |
| CI-only signing (release-please bot key) | free | Bot-key managed by GH | Partial (release tags only) | Partial | Rejected — narrow scope only |
| Dedicated bot account + SSH signing key for AI agents | free | +1 account to manage | ✅ Native | Same as SSH | Rejected for v1 — OpenCode commits as user; reopen if agents commit from CI outside OpenCode |

## Decision

Adopt **SSH commit signing** (`gpg.format=ssh`) as the canonical method for ALL commits on the paved road, **because**:

1. SSH signing is the 2026 boring industry-default for greenfield TypeScript projects on the paved-road forge — confirmed by every authoritative 2025-2026 source surveyed.
2. It reuses the forge-registered SSH authentication key (with a single additional "Signing key" upload step), eliminating GPG's keychain duplication and multi-machine sync pain.
3. The native forge "Verified" badge displays — visible to humans, auditors, and PR reviewers, which is leadership-visible for B2B SaaS production-grade context.
4. Hardware-backed keys (macOS Secure Enclave, Yubikey, 1Password SSH agent) provide strong key protection for SLSA L3 alignment.
5. Sigstore `gitsign` is the right SLSA-L3 destination but has a dealbreaker today (no Verified badge — issue #40 open since project inception) — explicit trip wire documents the migration path when the forge trust root is fixed.

Enforcement = Forgejo branch protection rule "Require signed commits" on default and release branches, configured as IaC per AgDR-0101 (OpenTofu).

Operational details (`git config` snippets, `allowed_signers` file convention, hardware-key onboarding guide, IaC branch-protection module) live in `CONTRIBUTING.md` + IaC modules and are **out of scope for this AgDR**.

## Consequences

### Enforcement mechanism

Forgejo branch protection rule **"Require signed commits"** enabled on:

- `main` (default branch)
- Release branches (per AgDR-0016 trunk-based mainline + AgDR-0108 release-please)
- Any long-lived integration branches

Configured as IaC per AgDR-0101 OpenTofu — branch-protection rules version-controlled, not click-ops.

### AI agents (OpenCode per AgDR-0157)

OpenCode commits AS the developer user — uses the user's local `git config` including the SSH signing key. No separate bot account needed in v1.

Trip wire: if AI agents start committing from CI workflows OUTSIDE OpenCode (e.g., a long-running autonomous agent in Forgejo Actions), adopt a dedicated bot forge account with its own SSH signing key.

### Tier-2 fitness function (per AgDR-0156)

Forgejo branch protection enforces signed commits mechanically. An unsigned commit cannot be pushed to a protected branch. Tier-2 verification = the branch-protection rule exists and the IaC module asserts it.

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

| Prior AgDR | How AgDR-0017 verifies it |
|---|---|
| AgDR-0131 (OWASP ASVS L2 baseline) | commit author authenticity at every commit |
| AgDR-0134 (SLSA L3 + SBOM) | partial — provenance starts at signed commit; full SLSA L3 requires more |
| AgDR-0011 (Git) + AgDR-0012 (Forgejo) | uses native primitives of both |

### Trip wires documented

- **MIGRATE TO HYBRID SSH+gitsign** when `sigstore/gitsign#40` closes and the forge adds the Sigstore CA root to its trust root — hybrid is the SLSA-L3-aligned destination ("SSH for humans + gitsign for CI/automated"). This is the most likely future revision.
- **Adopt dedicated bot forge account** with its own SSH signing key if AI agents start committing from CI workflows outside OpenCode.
- **Allow GPG transitionally** only if a future enterprise customer / SOC 2 auditor explicitly requires it — never the default.
- **Re-evaluate** if hardware-key UX shifts materially (1Password / Apple changing SSH agent posture).

### Token budget

McKinley innovation tokens spent: **0**. SSH is BSD OpenSSH already universally installed; reuses existing forge SSH key infrastructure; `gpg.format=ssh` is native Git ≥ 2.34. Cohesive with AgDR-0011 + AgDR-0012.

## Baseline & Deviations

**Baseline:** [Git documentation — `git config gpg.format ssh` (Git 2.34+)](https://git-scm.com/docs/git-config#Documentation/git-config.txt-gpgformat) + [Forgejo signing documentation](https://forgejo.org/docs/latest/user/signing/) — **Accessed:** 2026-05-12 <!-- # agdr-skip-url-check -->
**Archived:** https://web.archive.org/web/20260511210410/https://git-scm.com/docs/git-config
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Signing format default | Git docs ship `gpg.format=openpgp` as the default; SSH is opt-in | `gpg.format=ssh` MANDATORY on the paved road | 2026 industry consensus (tobywf, 1Password, Forgejo docs) treats SSH as the boring greenfield default; GPG is legacy keychain ceremony |
| Enforcement | Forgejo + Git docs frame signing as a developer-side choice | MANDATORY via Forgejo "Require signed commits" branch protection rule on `main` and release branches, applied as IaC per AgDR-0018 | AgDR-0131 + AgDR-0134 + AgDR-0156 require mechanical verification, not convention |
| Allowed signers file | Git docs frame `allowed_signers` as an optional verification file | Required convention (`.allowed_signers` at repo root OR per-dev global) for local verification + CI cosignature checks | Without it, signatures cannot be verified locally even though Forgejo verifies them server-side |
| Key reuse | Git/Forgejo docs allow separate auth + signing SSH keys | Same SSH key used for both auth and signing (single Forgejo upload with both flags) | Reduces keychain duplication; matches 1Password/Secure-Enclave UX assumptions on the paved road |

## Artifacts

- Developer setup doc: `CONTRIBUTING.md` § "Commit signing" (concrete `git config` snippets, forge UI steps to upload signing key, hardware-key recommendation)
- IaC branch protection: OpenTofu module per AgDR-0101 with `required_signed_commits = true`
- Allowed signers convention: `.allowed_signers` file at repo root OR per-developer global `~/.ssh/allowed_signers` (operational choice, out of scope here)

External sources:

- [GitHub Docs — Signing commits](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits)
- [GitHub Docs — About commit signature verification](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification)
- [Git 2.34 release notes (SSH signing introduced Nov 2021)](https://github.blog/2021-11-15-highlights-from-git-2-34/)
- [tobywf 2026-01 — Ditching GnuPG, signing commits with SSH](https://tobywf.com/2026/01/ditch-gnupg-signing-commits-with-ssh/)
- [1Password — Sign Git commits with SSH](https://developer.1password.com/docs/ssh/git-commit-signing/)
- [sigstore/gitsign GitHub (rejected — Verified badge gap)](https://github.com/sigstore/gitsign)
- [sigstore/gitsign#40 — forge-native Verified badge tracking (open since project inception)](https://github.com/sigstore/gitsign/issues/40)
- [Chainguard — Keyless Git commit signing with gitsign + Forgejo Actions (hybrid pattern reference)](https://www.chainguard.dev/unchained/keyless-git-commit-signing-with-gitsign-and-github-actions)
- [Buildkite — Signed Git commits with Sigstore + OIDC (hybrid pattern reference)](https://buildkite.com/resources/blog/securing-your-software-supply-chain-signed-git-commits-with-oidc-and-sigstore/)

## Backup mirror caveat

The AgDR-0012 4-layer backup architecture includes an automatic mirror to a personal GitHub account `Ness712` (read-only cold safety net). Mirror-pushed commits retain their SSH signatures, but GitHub displays them as "Unverified" because the signing key is not registered on that account. This is acceptable — the mirror is not a collaboration surface. To resolve cosmetically, upload the same SSH signing key to the `Ness712` GitHub profile (operational choice).
