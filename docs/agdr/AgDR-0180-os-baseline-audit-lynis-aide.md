---
id: AgDR-0180
timestamp: 2026-05-14T18:45:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-2.0-or-later + GPL-3.0-or-later
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/host-baseline/lynis.cron
    sha256: c46bd05f60c27daffac1a121873a62c29b915559ad5eb858050dc51eb0644ae1
---

# OS baseline audit + file integrity monitoring — Lynis + AIDE on every Ubuntu VPS

> In the context of ~4 Ubuntu LTS OVH VPS needing SOC2 OS-hardening + file-integrity evidence, I decided Lynis nightly + AIDE daily — both 10+y boring Debian-shipped covering CC6.1/CC7.1/CC7.2 — to achieve hardening evidence at 4-VPS scale without OpenSCAP ceremony, accepting AIDE re-baseline on legitimate upgrades.

## Context

- **Sister AgDR**: [AgDR-0179](AgDR-0179-host-cve-management-unattended-upgrades-needrestart-debsecan-vuls.md) covers CVE patching. This AgDR covers OS hardening + file integrity — orthogonal control surface.
- **SOC2 control mapping**:
 - **CC6.1** (logical access — file-system permission hygiene) → Lynis warnings on world-writable dirs, suspicious setuid
 - **CC7.1** (detection of vulnerabilities — also baseline) → Lynis hardening score trend
 - **CC7.2** (mitigation — file-integrity monitoring as detection control) → AIDE scheduled-comparison reports
- **Tool inventory landscape 2024-2026** (verified):
 - Lynis [CISOfy/lynis](https://github.com/CISOfy/lynis) — v3.1.6 released October 23, 2025; 3,912 commits; 65 releases; actively maintained. FOSS edition includes all baseline checks; Enterprise adds central dashboard + compliance mapping not needed at 4-VPS scale.
 - AIDE — ships in Debian/Ubuntu archive since the early 2000s, maintained, considered classical Linux file-integrity-monitoring tool.
 - ComplianceAsCode/content — v0.1.80 March 2026; ships `ssg-debian` and `ssg-debderived` (Ubuntu) profiles but Ubuntu coverage historically trails RHEL by 1-2 LTS cycles.
- **Excluded from scope**: CVE management ([AgDR-0179](AgDR-0179-host-cve-management-unattended-upgrades-needrestart-debsecan-vuls.md)), application config drift (separate AgDR), container image scanning ([AgDR-0140](AgDR-0140-trivy-as-container-image-scanner.md)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Lynis + AIDE — chosen** | Both 10+y / 20+y old; both Debian/Ubuntu archive; Lynis covers OS hardening categories, AIDE covers file integrity; complementary not redundant; SOC2 auditors recognise both; trivially scriptable to Prometheus textfile collector | Two tools instead of one; AIDE database needs careful management on legitimate package upgrades (false positives if not re-baselined) |
| Lynis only | Single tool; simplest topology | No file-integrity evidence; SOC2 CC7.2 control gap |
| AIDE only | Single tool; SOC2-friendly | No hardening baseline; CC6.1/CC7.1 control gap |
| OpenSCAP `ssg-ubuntu` only | NIST-blessed XCCDF format; auditor-recognised artifact | ComplianceAsCode Ubuntu coverage trails RHEL by 1-2 LTS cycles; false-clears on Ubuntu-specific items; XML ARF/XCCDF needs parser for Prometheus integration; over-ceremony at 4-VPS scale pre-audit |
| OpenSCAP + Lynis (both) | Auditor + practical | Two overlapping hardening tools; OpenSCAP added work without proportional value at 4 VPS pre-audit |
| osquery + vulnerability tables | Powerful endpoint visibility; Meta-scale-proven | Heavy at 4 VPS; SOC2 ROI emerges at 100+ endpoints |
| Wazuh (XDR/SIEM) | Comprehensive SOC2 platform | Significant infrastructure footprint; learning curve; over-ceremony at 4 VPS |
| Tripwire commercial | Original file-integrity tool; commercial SOC2-friendly | Paid; out of self-host scope; AIDE is the boring OSS equivalent |
| Chef Inspec / serverspec / goss | Compliance-as-code testing | Covered by Ansible idempotence + Lynis; overlap without unique value here |
| Hand-written shell hardening checks | Maximum control | Reinvents Lynis; maintenance burden; loses 18 years of refined check library |

## Decision

Chosen: **Lynis nightly + AIDE daily**, because (1) **Lynis is boring 5/5** — CISOfy 2007+, v3.1.6 Oct 2025, FOSS edition fully featured, single ~30s binary, key=value output trivially routed to Prometheus textfile collector, covers exactly the OS-hardening categories (SSH, kernel sysctls, permissions, setuid hygiene) where ComplianceAsCode Ubuntu profiles trail; (2) **AIDE is boring 5/5** — Debian-shipped ~20y, the OSS equivalent of Tripwire commercial, recognised by SOC2 auditors as the file-integrity-monitoring control evidence; (3) **the two cover orthogonal SOC2 controls** — Lynis → CC6.1/CC7.1 (hardening baseline), AIDE → CC7.2 (file-integrity detection); (4) **OpenSCAP is deferred to SOC2-readiness T-9 months** — when the auditor's exact XCCDF artifact requirement is known, adding ssg-ubuntu at that point is a 2-day task; before then Lynis covers the same categories with less ceremony; (5) **osquery / Wazuh are deferred** — SOC2 ROI emerges at endpoint count we don't have yet; (6) **trade-offs accepted**: two tools instead of one, AIDE database management requires re-baselining on legitimate package upgrades (handled by the same Ansible role that drives unattended-upgrades — re-baseline AIDE after each upgrade window). 0 McKinley innovation tokens spent.

## Consequences

- **Provisioning**: paved-road Ansible role `roles/host-baseline` installs and configures both tools on every VPS.
 - Lynis: nightly cron at 02:00 local; output to `/var/log/lynis-report.dat`; small awk/jq adapter writes `lynis_hardening_index{host}`, `lynis_warnings_count{host}`, `lynis_suggestions_count{host}` to `/var/lib/node_exporter/textfile/`.
 - AIDE: initial database built at provision time; daily integrity check at 03:00 local; output diff to `/var/log/aide-diff.log`; adapter emits `aide_changed_files{host}` to textfile collector; alerts on non-zero count.
 - **AIDE hardening against root-level intruder** (classical FIM weaknesses — addressed because AIDE-on-same-host + auto-re-baseline is otherwise invisible to an attacker who compromised root):
  - **Off-host database storage**: the AIDE reference database (`/var/lib/aide/aide.db`) is shipped immediately after each (re)baseline to a SeaweedFS WORM bucket (per [AgDR-0090](AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) S3-compatible object storage). Daily integrity check pulls the off-host DB to a tmpfs path, runs `aide --check`, and discards. Attacker root-on-host cannot tamper with the reference DB.
  - **Signed report shipping**: AIDE diff reports are SSH-shipped to a bastion log host (per [AgDR-0125](AgDR-0125-loki-as-logs-aggregator.md) Loki, write-only journal) within 60s of generation. The log host's bucket is append-only WORM-style (per SeaweedFS bucket policy). Attacker root-on-host can suppress the next report, but cannot delete past reports — the *gap* itself is the alert (P2 alert: `aide_last_report_age_seconds{host} > 90s`).
  - **Honest residual gap**: AIDE reads via libc; a kernel-rootkit-hooked libc lies about file metadata and AIDE sees a clean filesystem. AIDE detects amateurs and lazy intrusions, not kernel-level adversaries. SOC2-relevant since the auditor's expected FIM control is "detect unauthorised changes by non-root users + privileged-user accidents" — both covered.
- AIDE re-baselining: triggered by the same Ansible role after every unattended-upgrade reboot window via a **signed re-baseline manifest** (Ansible Vault-signed list of package upgrades + expected file delta). The re-baseline only runs if (a) the manifest signature verifies AND (b) the observed file delta is a subset of the expected delta. Out-of-band file changes block re-baseline and surface as P2 alerts. This closes the "attacker rides the upgrade window to inject backdoored binaries" path.
- **Prometheus + Grafana**: dashboard `host-baseline-coverage.json` displays Lynis hardening index trend (target ≥ 80, alert if drops by > 5 points) + AIDE changed-files count per host (target = 0, alert if > 0 outside of an upgrade window).
- **Alerts**:
 - **P3**: Lynis hardening index drops by > 5 points host-over-host (regression)
 - **P3**: Lynis warnings count > 10 (new critical-tier warnings appeared)
 - **P2**: AIDE reports changed files > 0 outside of an upgrade window (potential intrusion)
- **SOC2 evidence chain**: monthly Lynis report archived (key=value text, ~50KB/host) + monthly AIDE diff log archived → SeaweedFS WORM bucket, 90-day minimum retention. Auditor request "show file-integrity monitoring evidence" → here is the AIDE archive.
- **Re-evaluation triggers**:
 - SOC2 auditor asks for XCCDF / SCAP artifact format specifically → add OpenSCAP ssg-ubuntu profile alongside Lynis at T-9 months
 - Endpoint count grows past ~20 → evaluate osquery + Fleet for centralised endpoint visibility
 - AIDE false-positive rate proves unmanageable on legitimate upgrades → consider Tripwire Open Source or Wazuh FIM module
 - Lynis maintenance cadence slips (no release > 18 months) → reconsider against successors
- **Migration path** if superseded: Lynis → OpenSCAP ssg-ubuntu (XCCDF artifacts feed similar Grafana panels via Trivy-Operator or scap-security-guide-grafana); AIDE → Wazuh FIM (heavier but more integrated).

## Baseline & Deviations

**Baseline:** [CISOfy Lynis — Documentation](https://cisofy.com/documentation/lynis/) — **Accessed:** 2026-05-14
**Archived:** https://web.archive.org/web/20260514181915/https://cisofy.com/documentation/lynis/
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Run frequency | Vendor docs treat manual / on-demand as default | Nightly cron + Prometheus integration | Continuous evidence > on-demand for SOC2 trail |
| Output consumption | Vendor expects human-read terminal output / Enterprise dashboard | Parse `lynis-report.dat` key=value → node_exporter textfile collector → Grafana | FOSS edition has no central dashboard; textfile collector route is boring and free |
| Enterprise edition for central dashboard | Vendor recommends Enterprise for fleet view | Skipped — Grafana fed by textfile collector serves the same purpose at 4-VPS scale | Cost avoidance; 4 hosts do not justify Enterprise licensing |
| File integrity monitoring | Lynis docs do not cover FIM (out of Lynis scope) | AIDE added alongside | FIM is a separate SOC2 control; Lynis is hardening-only, AIDE is integrity-only — complementary not redundant |
| Plugin layer | Vendor offers plugins for specific compliance frameworks (e.g. CIS, NIST) | Default profile only, no plugins enabled | At 4-VPS pre-audit scale, default checks are sufficient; revisit at T-9 months SOC2 readiness when auditor's specific framework is known |

## Artifacts

- This AgDR
- [templates/observability/host-baseline/](../../templates/observability/host-baseline/) — Ansible role + Lynis cron + AIDE config + Grafana dashboard JSON (to be created at execution time)
- Companion AgDRs: [AgDR-0179](AgDR-0179-host-cve-management-unattended-upgrades-needrestart-debsecan-vuls.md) (host CVE management — orthogonal), [AgDR-0123](AgDR-0123-prometheus-as-metrics-collector.md) (Prometheus), [AgDR-0124](AgDR-0124-grafana-as-dashboards-and-alerting.md) (Grafana), [AgDR-0131](AgDR-0131-application-security-baseline-owasp-asvs-l2.md) (app security baseline), [AgDR-0132](AgDR-0132-infrastructure-hardening-cis-benchmarks.md) (infra hardening CIS umbrella)
- [CISOfy Lynis documentation](https://cisofy.com/documentation/lynis/)
- [GitHub — CISOfy/lynis](https://github.com/CISOfy/lynis)
- [AIDE — Advanced Intrusion Detection Environment](https://aide.github.io/)
- [Debian Manpages — aide(1)](https://manpages.debian.org/bookworm/aide/aide.1.en.html)
- [GitHub — ComplianceAsCode/content](https://github.com/ComplianceAsCode/content) — referenced as deferred OpenSCAP alternative
- [OpenSCAP project](https://www.open-scap.org/) — referenced as SOC2-readiness future option
