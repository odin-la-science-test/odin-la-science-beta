# Checklist — paved-road file-delivery model (AgDR-0223)

Manual reviewer gate. For each shared file added or changed in the paved road, confirm it follows the delivery model.

- [ ] **Classified by nature, not location.** The file is judged _generic_ (common to every paved-road project → belongs to spr) vs _project-specific_ — not by where it currently happens to sit. Generic content found only in a consumer is a **drift to lift back to spr**.
- [ ] **Default is `managed`.** A generic file is `managed` (overwritten on sync, `{{VAR}}` substitution) — never `merge`. Project variation that is only values (name, domain, ports) stays as **variables**, not divergent files.
- [ ] **Customisation goes through a layer, never the base.** If the file must be customised: **native override first** (`compose.override`, `extends`, `FROM`, `import`, `*.local`, AgDR `overrides.yaml`/`local/`); else **generate** the final file as base ⊕ delta (projen `ObjectFile` deep-merge technique). The `managed` base is never hand-edited.
- [ ] **No `merge` by default.** `merge` is **refused** as a normal mode. It is allowed only as a documented, **PO-gated exceptional recourse** (a format with no native override and no generation yet), declared per-file with justification — never automatic.
- [ ] **Generation built per real case.** A deep-merge/generation path is added only when a concrete file needs it (e.g. `package.json`), not as a pre-emptive generic engine. projen is a design reference, not a dependency.
- [ ] **Generic lives in spr (SSOT).** The `managed` overwrite must be relied on to keep generic content in spr; nothing generic is left to accumulate in a consumer.
