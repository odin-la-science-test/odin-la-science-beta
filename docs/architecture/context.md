---
title: 'System Context (C4 level 1)'
description: 'OLS system context — actors and external systems, per AgDR-0147.'
last_updated: '2026-05-29'
audience: 'architect'
status: 'published'
agdr_refs: ['AgDR-0147']
---

# System Context (C4 level 1)

Per [AgDR-0147](../agdr/AgDR-0147-architecture-documentation-c4-vocabulary-informal-mermaid-and-agdrs.md):
informal Mermaid `flowchart` with C4 vocabulary. This is the **Context** level —
OLS as a single box, its human actors, and the external systems it talks to.
The internal containers are in [`containers.md`](containers.md).

```mermaid
flowchart TB
  subgraph actors[People]
    student[Student / Researcher<br/>authenticated user]
    guest[Guest<br/>anonymous JWT, free modules]
    admin[Site admin]
  end

  ols([OLS platform<br/>learning + LIMS + scientific tools])

  subgraph ext[External systems]
    google[Google / CAS<br/>federated login - OIDC]
    stripe[Stripe<br/>billing + tax]
    smtp[Infomaniak SMTP<br/>transactional email]
    ovh[OVHcloud Secret Manager<br/>secrets - Vault KV2, mTLS]
    llm[Anthropic + OpenRouter<br/>LLM providers, via LiteLLM]
    bacdive[BacDive / DSMZ<br/>bacteriology catalog data]
  end

  student --> ols
  guest --> ols
  admin --> ols
  ols -->|OIDC sign-in| google
  ols -->|payments| stripe
  ols -->|sends mail| smtp
  ols -->|reads secrets| ovh
  ols -->|AI features| llm
  ols -->|catalog ingestion| bacdive
```

## Notes

- **Actors** — authenticated users (students/researchers), anonymous **guests** with a
  real anonymous JWT (free modules, per the guest-mode capability), and site admins.
- **Federated login** — Google + university CAS via OIDC (`openid-client`, AgDR-0187);
  email/password + MFA also supported.
- **External systems** are all reached server-side; secrets come from OVHcloud Secret
  Manager (AgDR-0105), never inlined. LLM traffic is brokered by the self-hosted LiteLLM
  proxy (AgDR-0174), not called directly.
- **BacDive/DSMZ** catalog data is gated on a commercial-use licence before GA
  (AgDR-LOCAL-0002) — see the open legal tracking item.
