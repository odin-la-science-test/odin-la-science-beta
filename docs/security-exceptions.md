---
title: 'Security exceptions — accepted / known vulnerabilities'
description: 'Per-CVE accepted-risk register for Trivy HIGH/MEDIUM findings that are report-only under the AgDR-0140 CRITICAL-only gate.'
last_updated: '2026-06-19'
audience: 'developer'
status: 'published'
agdr_refs: ['AgDR-0140', 'AgDR-0144']
---

# Security exceptions — accepted / known vulnerabilities

Per [AgDR-0140](agdr/AgDR-0140-trivy-as-container-image-scanner.md) §"CI gating policy":
the Trivy **image** gate blocks on **fixable CRITICAL** CVEs only; **HIGH and below are
report-only** (weekly full-report cron + this file). This file records the HIGH/MEDIUM
findings that are knowingly accepted — with rationale and an upstream-removal trigger —
so the weekly report's HIGH set is triaged, not silently ignored. AgDR-0140 names this
file as the place to "document acceptable risk per CVE".

## c2pa-node@0.5.26 — bundled Rust crates (rust-openssl / rustls-webpki)

| Field      | Value                                                                                                                                                     |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component  | `c2pa-node@0.5.26` → `dist/Cargo.lock` (prebuilt native addon)                                                                                            |
| Crates     | `openssl` (rust-openssl) 0.10.72 ; `rustls-webpki` 0.103.1                                                                                                |
| Advisories | CVE-2026-41676, CVE-2026-41678, CVE-2026-41681, CVE-2026-41898, **CVE-2026-42327** (RCE via crafted certificate), GHSA-82j2-j2ch-gfr8 (rustls-webpki DoS) |
| Severity   | HIGH ×6 ; CRITICAL 0                                                                                                                                      |
| Fixed in   | rust-openssl ≥ 0.10.79 ; rustls-webpki ≥ 0.103.13                                                                                                         |
| Origin     | introduced with c2pa-node (#691, inspection Content Credentials) ; advisories published 2026-06                                                           |

**Why not bumped:** `c2pa-node@0.5.26` is the **latest** release (2025-08-16); the
advisories are newer (2026-06), so no upstream-patched c2pa-node exists yet. The Rust
crates are compiled into c2pa-node's prebuilt native binary — not resolvable via pnpm
overrides.

**Why accepted (exploitability LOW for OLS):** the dominant attack vector for these
advisories is parsing/verifying an UNTRUSTED certificate (CVE-2026-42327 is explicitly
"RCE via a crafted certificate"). OLS uses c2pa-node **SIGN-ONLY** —
`apps/api/src/modules/inspection/inspection-c2pa.ts` is the single consumer
(`createC2pa({ signer })` → `ManifestBuilder` → `c2pa.sign()` with OLS's own key); it
never `.read()`s or verifies an externally-supplied certificate, so that dominant vector
is absent. Residuals NOT formally excluded (low likelihood, recorded for honesty):
(a) per-CVE affected-function not individually verified against the upstream advisories —
one (CVE-2026-41676) is a generic buffer-overflow; (b) the signing flow fetches an
RFC-3161 TSA timestamp whose response carries certificates — a narrow path gated by TSA
trust + TLS, whose internal c2pa-rs call chain was not traced. These are HIGH (not
CRITICAL) regardless, so per AgDR-0140 they are report-only, never a deploy gate.

**Removal trigger:** bump `c2pa-node` once it ships rust-openssl ≥ 0.10.79 +
rustls-webpki ≥ 0.103.13, then delete this entry (tracked via the Renovate dependency
dashboard / weekly Trivy report).
