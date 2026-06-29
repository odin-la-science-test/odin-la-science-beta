---
id: AgDR-LOCAL-0047
timestamp: 2026-06-17T13:49:25Z
agent: claude-code
model: claude-opus-4-8
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
user_validated_date: 2026-06-17
user_validated_by: Gabriel Mille
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/pdf-toolkit-module-beta.md
---

# In-app PDF toolkit module (beta) — PRODUCT-kind on Hugin lab, owns an `ols-pdf` library, v1 merge + split via pdf-lib (applies AgDR-0224)

> In the context of OLS's all-in-one positioning, facing users leaving the platform to manipulate PDFs, I decided a beta PDF toolkit **module** — PRODUCT-kind (AgDR-0224) on Hugin lab, owning an `ols-pdf` document library, v1 = merge + split via **pdf-lib** — to keep PDF work in-app, accepting a deliberately narrow v1. Two-way door (lib + module swappable).

## Context

- OLS differentiates on **all-in-one collaboration** — it builds native messaging / video / presence instead of sending users to Slack / Zoom ([AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) Hugin lab; `docs/explanation/avantages-concurrentiels.md`). Labs handle PDFs constantly (reports, results, SOPs, signed records), so keeping PDF manipulation **in-app** is consistent with that DNA, not scope creep.
- **The classification question (the PO's "I don't know"):** files already live in the file-managing modules ([AgDR-LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md): `ols-files / ols-notes / ols-quickshare / ols-mail / chat-files`), which handle **all** files, not just PDFs. By the [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) **deletion test** (*"delete every other module — what remains?"*), a module that only **operates** on those files owns nothing → SHARED-SERVICE. To be a **PRODUCT** (a destination "like the other modules"), it must **own a domain** — so it owns its **own** `ols-pdf` document library: PDFs assembled / edited / managed there are its entities (source may be an **import** from another module or an upload). "The files are already elsewhere" is about the *source*, not ownership of the *result*.
- **Engine reality (vendor docs, fetched 2026-06-17):** **pdf-lib** creates AND modifies existing PDFs — merge, split, `copyPages()`, fill/flatten forms — pure-JS, **no native deps**, MIT ([pdf-lib.js.org](https://pdf-lib.js.org/), [github.com/Hopding/pdf-lib](https://github.com/Hopding/pdf-lib)). **pdfkit** (already a dep for the inspection-bundle PDF, #478) is a *generation* library — *"a PDF document generation library… makes creating… documents easy"* — it does **not** load/merge/split existing PDFs ([pdfkit.org](https://pdfkit.org/)). **Stirling-PDF** is a heavyweight self-hosted **web service** (60+ tools incl. OCR / convert / compress, freemium enterprise tier) ([docs.stirlingpdf.com](https://docs.stirlingpdf.com/)).
- **Gate A (existing AgDRs):** composes — does not contradict — [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) (module KIND, the parent this maps), [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (registry), [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) (product = the only gated kind), [AgDR-LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) (per-module bucket + `FileStorageSPI`), [AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md) (SeaweedFS), [AgDR-0235](../AgDR-0235-regulated-electronic-signature-mechanism.md) / [AgDR-LOCAL-0039](AgDR-LOCAL-0039-regulated-electronic-signatures-ols-records.md) (e-signature — the "sign" op is **reused**, never reinvented).
- **Gate B (scope):** **Local.** This is an OLS product-surface decision (which module, kind, placement, engine, scope) — a **mapping** of the paved AgDR-0224 KIND taxonomy, non-generalisable to spr's audience. The generic part (pdf-lib as a PDF-manipulation library) is bundled here; promote a paved kernel only if a second consumer ever needs it (same lock as LOCAL-0046).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — PRODUCT-kind module on Hugin, owns an `ols-pdf` library, v1 merge + split via pdf-lib + a dual SHARED-SERVICE capability (chosen)** | All-in-one DNA; **passes the 0224 deletion test** (owns a domain); pdf-lib runs in-process (MIT, no new service); reuses LOCAL-0018 storage + the e-sign mechanism; dual role lets other modules invoke ops (cahier→PDF, merge inspection bundle #478) | One new module + bucket; deliberately narrow v1 |
| B — SHARED-SERVICE capability only (operations on other modules' files, no owned library) | No new owned storage; lighter | **Not a destination** — loses the "product, like the other modules" the PO wants; nothing to navigate to |
| C — Self-host Stirling-PDF (full 60+-tool service) | Maximal capability (OCR / convert / compress) immediately | A whole web service to deploy / operate + a freemium tier; massive over-engineering for a 2-op beta (n=1 trap) |
| D — pdfkit (already a dependency) | No new dependency | **Generation-only** — cannot load/merge/split existing PDFs (pdfkit docs); wrong tool for a manipulation module |

## Decision

Chosen: **Option A**, because (1) the PO's intent is an in-app **destination** ("like the other modules"), which the 0224 deletion test only permits for a kind that **owns a domain** — so the module owns its own `ols-pdf` library rather than merely operating on other modules' files; (2) **pdf-lib** is the boring, sourced fit for v1 (merge + split are exactly its documented native ops, pure-JS, MIT, zero new service), whereas pdfkit cannot manipulate existing PDFs and Stirling-PDF is a service-sized over-build for two operations; (3) a **dual SHARED-SERVICE capability** (allowed by AgDR-0224 for dual roles) lets other modules invoke PDF ops (notebook→PDF, merge the inspection-evidence bundle #478) without duplicating the engine; (4) **signing reuses** the executed e-signature mechanism (AgDR-0235 / LOCAL-0039), deferred to v2 — not reinvented; (5) it is the **boring choice** — composing the existing module-registry, storage and kind patterns, inventing nothing.

## Consequences

- **Registration / placement:** a new module via the registry ([AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md)) declared `kind: product` ([AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md)) → primary navigation on **Hugin lab** ([AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md)), listed in the access-tier catalogue ([AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md)) (product is the only gated kind).
- **Storage:** a new `ols-pdf` bucket behind `FileStorageSPI` ([AgDR-LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md)) on SeaweedFS ([AgDR-0090](../AgDR-0090-seaweedfs-as-s3-compatible-object-storage.md)); upload validation (size / MIME) is mandatory — arbitrary-PDF upload is an attack surface (resource exhaustion, malicious PDF).
- **Engine:** `pdf-lib` added as a dependency (the consumer-owned `scaffold-once` `package.json`, per AgDR-0007/0223); **pdfkit is untouched** (still the inspection-bundle *generator*, #478) — the two are complementary (generate vs manipulate).
- **v1 scope:** **merge** (combine PDFs / assemble a dossier — ties into the #478 inspection bundle) + **split / extract pages**. A **dual SHARED-SERVICE capability** exposes these to other modules.
- **Deferred (trip-wires):** (a) **sign / annotate → v2**, reusing the e-signature mechanism (AgDR-0235 / LOCAL-0039), not a new signer; (b) **OCR / convert / compress** are out of pdf-lib's scope → if demanded, re-evaluate **self-hosted Stirling-PDF** (sovereignty-fit, AgDR-0003); (c) do not exceed ~2–3 ops in v1 without re-deciding (avoid the "rebuild iLovePDF" creep); (d) upload security (size / type / AV) before any public exposure.

## Baseline & Deviations

**Baseline:** [pdf-lib — official documentation (create AND modify PDFs: merge, split, copy pages, forms; pure-JS, no native deps)](https://pdf-lib.js.org/) — **Accessed:** 2026-06-17
**Archived:** https://web.archive.org/web/20260617000000/https://pdf-lib.js.org/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**

- pdf-lib *"merge multiple PDFs into a single document"* + *"split a single PDF into separate ones"* + `copyPages()` — the exact v1 ops, confirmed on the official site + GitHub README.
- pdf-lib runs *"in any modern JavaScript runtime… Node, Browser, Deno, React Native"* with **no native dependencies** — fits an in-process Node/NestJS engine, MIT-licensed.
- pdfkit is documented as a *"PDF document **generation** library"* (pdfkit.org) with no load/merge/split of existing PDFs — confirming it is the wrong engine for manipulation and that the two libraries are complementary.

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Tooling form | A full self-hosted PDF service (Stirling-PDF, 60+ tools) is the maximal option | A **library** (pdf-lib) in-process, two ops | A 2-op beta does not justify operating a whole web service (n=1); Stirling stays the trip-wire if OCR/convert/compress land |
| Scope breadth | General PDF tools ship ~25 operations | Two operations (merge, split) in v1 | Narrow-by-design beta bounded by pdf-lib's native ops ∩ OLS lab workflows; not general-public popularity |

## Artifacts

- This AgDR
- [pdf-lib — official site](https://pdf-lib.js.org/) — vendor-docs — chosen engine: create/modify, merge/split, forms, pure-JS
- [pdf-lib — GitHub (Hopding/pdf-lib, MIT)](https://github.com/Hopding/pdf-lib) — vendor-docs — license + `copyPages()` merge/split confirmation
- [PDFKit — official site](https://pdfkit.org/) — vendor-docs — generation-only (rejected as the manipulation engine; retained for #478 generation)
- [Stirling-PDF — documentation](https://docs.stirlingpdf.com/) — vendor-docs — self-hosted full-suite service (trip-wire for OCR/convert/compress)
- Related AgDRs: [AgDR-0224](../AgDR-0224-module-kind-taxonomy-shell-surface-placement.md) (KIND taxonomy — applied), [AgDR-LOCAL-0003](AgDR-LOCAL-0003-dual-platform-product-surface-munin-atlas-hugin-lab.md) (Hugin lab), [AgDR-LOCAL-0004](AgDR-LOCAL-0004-module-registry-extension-architecture.md) (registry), [AgDR-LOCAL-0007](AgDR-LOCAL-0007-module-access-tiering-student-professional-guest.md) (gating), [AgDR-LOCAL-0018](AgDR-LOCAL-0018-file-storage-per-module-buckets-nextcloud-swap.md) (storage), [AgDR-0235](../AgDR-0235-regulated-electronic-signature-mechanism.md) / [AgDR-LOCAL-0039](AgDR-LOCAL-0039-regulated-electronic-signatures-ols-records.md) (e-sign — reused for v2), [AgDR-0006](../AgDR-0006-paved-road-override-mechanism.md) (the LOCAL override this exercises — net-new, no `supersedes:`)