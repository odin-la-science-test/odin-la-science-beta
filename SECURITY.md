# Security policy

Canonical security disclosure policy — AgDR-0131 (Application Security Baseline aligned to OWASP ASVS L2). Edit the email/timeline below to match your project, but the structure (versions table, reporting channel, SLAs, OWASP ASVS L2 reference) is the paved-road shape.

## Supported versions

Only the latest minor release line receives security fixes.

|  Version | Supported |
| -------: | :-------: |
|   latest |    ✅     |
| < latest |    ❌     |

## Reporting a vulnerability

Email **<security@odinlascience.fr>** with a description, reproduction steps, and your preferred contact channel. PGP key on request.

Do **not** open a public issue, pull request, or post on social media before we have published a fix and coordinated disclosure timeline with you.

## Response SLAs

| Stage                                 | Target                    |
| ------------------------------------- | ------------------------- |
| Acknowledgement                       | within 2 business days    |
| Initial triage + severity (CVSS v3.1) | within 5 business days    |
| Fix or mitigation for High/Critical   | within 30 days            |
| Public disclosure                     | coordinated with reporter |

## Scope

In scope:

- Production deployment at odinlascience.fr
- Container images we publish to our registry
- Source code in this repository

Out of scope:

- Third-party services we integrate with (report to the upstream provider)
- Denial-of-service via raw resource exhaustion against shared SaaS dependencies
- Findings that require unrealistic preconditions (compromised admin device, etc.)

## Baseline

This project aligns to **OWASP ASVS L2** (Application Security Verification Standard). The mapping from ASVS controls to our concrete implementation is governed by [AgDR-0131 — application security baseline (OWASP ASVS L2)](docs/agdr/AgDR-0131-application-security-baseline-owasp-asvs-l2.md). Deviations are documented as AgDRs.
