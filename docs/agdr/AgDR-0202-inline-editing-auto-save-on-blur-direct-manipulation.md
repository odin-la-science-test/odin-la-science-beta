---
id: AgDR-0202
timestamp: 2026-05-29T01:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/inline-editing-auto-save-on-blur-direct-manipulation.md
---

# Inline editing with auto-save-on-blur across detail panels and collection views (in-cell + drag-as-edit) — direct-manipulation pattern (Shneiderman 1983, Notion / Linear / Airtable / Smartsheet convergence)

> In the context of SaaS records edited in detail panels AND data views, I decided inline auto-save-on-blur (no Edit/Save buttons) per Shneiderman direct manipulation — one `onPatch` field-write channel routed by view×field-type, read-only for complex/regulated fields — accepting save-discoverability cost (two-way door).

## Context

- Any SaaS that exposes user-editable records (people, items, projects, notes, contacts, …) faces the **edit-UX choice**: modal/dedicated-edit-page with explicit Save (CRUD-era pattern) vs **inline auto-save-on-blur** (direct manipulation). The choice is structural — it propagates to every form in the product.
- Direct manipulation is the canonical HCI principle since **Ben Shneiderman (1983)** ([NN/g — Direct Manipulation](https://www.nngroup.com/articles/direct-manipulation/)) — *"users can see visual representations of the objects that they can interact with… can immediately observe the effects of their actions"*, *"actions are invoked physically via clicks, button presses, menu selections, and touch gestures"*, *"because of the visibility of the system state, it's easy to check whether each action produced the right result"*, *"recognition instead of recall to see what they could do"*. Auto-save-on-blur is the natural implementation: no mode switching (view → edit → save → view), the object IS the input.
- Industry convergence on the pattern:
  - **Notion** ([Intro to databases](https://www.notion.com/help/intro-to-databases)) — *"Click on the value to edit"*. No save button. Click out = saved.
  - **Linear** — every detail-panel field is inline-editable; no Edit mode.
  - **Airtable** — cell-level inline editing on tables and detail forms.
  - **GitHub Projects** — field-level inline editing post-2021.
  - **Coda, Asana, Monday** — all converge on inline + auto-save.
- The paved road has no AgDR on edit UX. Confirmed gap via `grep -i "inline.edit|auto.save|direct.manipul" docs/agdr/`. Adjacent: [AgDR-0046](AgDR-0046-frontend-folder-structure-scenes-pattern-type-based-shared.md) frontend folder structure (per-scene primitives); [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) react-hook-form (forms library — agnostic on inline vs modal).
- HCI trade-off: auto-save loses the explicit "I'm done editing" signal that explicit Save buttons provide. Mitigations: visible saving indicator (subtle spinner/dot), undo support (Ctrl+Z), per-field validation surfaced inline.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — Inline auto-save-on-blur: every editable field is in-place editable; changes persist on blur; no Edit/Save buttons; subtle saving indicator + undo (chosen)** | Direct manipulation per Shneiderman 1983 (40+ years of HCI evidence); industry convergence at multi-module scale (Notion, Linear, Airtable, Coda, GitHub Projects, Asana, Monday); zero mode switching (view ⇄ edit) — faster editing flow; reduces form-cognitive-load (no "did I save?" anxiety); composes with [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) react-hook-form (controlled inputs + per-field validation) | Save-discoverability onboarding cost (users coming from explicit-Save apps need to learn the pattern — typically 1-3 sessions); racing-write bug surface (debounce + last-write-wins or per-field conflict detection); audit-trail granularity per-field-blur vs per-form-submit |
| B — Explicit Edit/Save buttons (CRUD modal) | Familiar from legacy apps; explicit "I'm done" signal | Mode switching cost (view → edit → save → view) on every change; abandons direct manipulation; doesn't scale to large records (every visit becomes a full-form submit) |
| C — Edit-mode toggle (one button to switch the whole panel between read-only and edit, save on toggle-back) | Hybrid (explicit mode, but bulk-save) | Combines drawbacks of A and B; users still face mode switch; loses per-field save granularity |
| D — Real-time collaborative editing (CRDT/OT) on every field | Maximum collaboration | Massive scope; only justified for multi-user-concurrent edits (docs, whiteboards); overkill for single-user-edit detail panels |
| E — Form-level submit with autosave-as-draft on idle | Draft preserved + explicit submit | Conflates "current value" with "draft": confusion on whether others see your draft; only relevant for review-required workflows (covered by per-domain AgDR e.g. ELN counter-sign) |

## Decision

Chosen: **Option A — inline auto-save-on-blur with subtle saving indicator + undo support**, because:

1. **40-year HCI evidence (Shneiderman 1983)**: direct manipulation is the textbook HCI principle. Auto-save-on-blur is its natural implementation for forms. *"Recognition instead of recall"* — the object IS the input, no mental model of "view-mode vs edit-mode".

2. **Industry convergence**: Notion, Linear, Airtable, Coda, GitHub Projects, Asana, Monday all converge on inline + auto-save at multi-module scale. The pattern has been independently arrived at — the boring choice has accumulated enormous design evidence.

3. **No mode switching**: the cost of view⇄edit toggling compounds with edit frequency. For LIMS / data-management SaaS where every record gets edited dozens of times, the savings are substantial.

4. **Save discoverability mitigated by**:
   - **Visible saving indicator**: subtle spinner / dot near the input during the debounce + save window. Confirms "your change went through".
   - **Undo (Ctrl+Z)**: per-field history backed by the [AgDR-0197](AgDR-0197-undo-redo-and-history-command-log-capability.md) undo/redo capability when adopted. Restores the previous value.
   - **Inline validation**: invalid changes are flagged + NOT saved; the field highlights the error. No silent failure.

5. **Composes with [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) react-hook-form**: react-hook-form's per-field controlled inputs + per-field validation map directly to the inline pattern. Detail-panel fields use react-hook-form internally; auto-save fires on blur via `onBlur` handler.

6. **Boring choice (0 McKinley innovation tokens)**: direct manipulation (1983) + auto-save-on-blur (Notion 2013+) are the boring incumbent patterns. Zero invention.

7. **`standard-adoption` synthesis kind**: this AgDR adopts Shneiderman direct manipulation + Notion-canonical inline editing pattern verbatim.

## Consequences

### Canonical contract (tier 3 checklist)

A checklist (`fragments/checklists/inline-editing-auto-save-on-blur-direct-manipulation.md`) enumerates the conformance items: per-field controlled inputs, blur-triggered debounced save, saving indicator, undo support, validation surfacing, draft fallback on network failure.

### UI contract

- **Detail panels** for collection-module entities (the records: person, item, project, ...) render every editable field as an inline editable input. NO global "Edit" button. NO global "Save" button.
- **Save trigger**: `onBlur` with 500ms debounce (avoid double-save on focus-shift inside the same control group); explicit `Enter` saves immediately for text fields.
- **Visual saving indicator**: a subtle spinner or status pill ("Saving..." / "Saved 2s ago") near the input, fading out after success.
- **Validation**: per-field inline, surfaced as red border + tooltip on hover. Invalid changes are NOT saved.
- **Conflict detection**: optimistic last-write-wins by default; for high-collaboration domains, per-field version stamps surface a "this field was edited elsewhere — reload?" banner.
- **Undo**: integrates with [AgDR-0197](AgDR-0197-undo-redo-and-history-command-log-capability.md) undo/redo capability (Ctrl+Z restores previous value).

### Backend contract

- **PATCH** semantics: the field's `onBlur` saves only the changed field (HTTP `PATCH /api/<resource>/<id>` with the single changed property), not the whole entity. Reduces network + audit-log volume.
- **Idempotency**: per-field saves are naturally idempotent (last write wins on the same value).
- **Validation**: the same Zod schema ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) validates the PATCH body; only the field present is validated.

### Inline-edit primitives

A small set of primitives covers ≥90% of cases:
- `<InlineText>` — single-line text.
- `<InlineTextarea>` — multi-line text (Enter inserts newline; blur saves).
- `<InlineNumber>` — number with min/max.
- `<InlineSelect>` — dropdown.
- `<InlineDate>` — date picker (saves on close).
- `<InlineToggle>` — boolean (saves on click).
- `<InlineMultiSelect>` — multi-pick chips.

Each primitive accepts `value`, `onSave(newValue)`, `validate(newValue)`, `disabled?`. Internally uses [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) react-hook-form for state; surface saving status + validation.

### In-view / in-cell editing — the generic view-mutation channel

Inline editing is **not** confined to the detail panel: the same per-field PATCH drives editing **inside the data views** (table, cards, board, calendar, timeline/gantt). Leading data apps converge on a **routed** model — editability is a function of **(view type × field type × gesture)**, never a global toggle:

- **Grid/table** is the inline-cell surface; **wide records route to the (nonmodal) panel** so adjacent rows stay referenceable ([NN/g — Data Tables](https://www.nngroup.com/articles/data-tables/); [Airtable grid](https://support.airtable.com/docs/airtable-grid-view)).
- **Non-grid views edit exactly one field by gesture**: board/kanban **drag → the grouping field** (constrained to single-value types) ([Notion boards](https://www.notion.com/help/boards); [Smartsheet card view](https://help.smartsheet.com/articles/2302238-using-card-view-to-visualize-your-project); [Linear board](https://linear.app/docs/board-layout)); calendar **drag → the date** ([Airtable calendar](https://support.airtable.com/docs/getting-started-with-airtable-calendar-views)); timeline/gantt **edge-drag → range, center-drag → move both dates** ([Smartsheet Gantt](https://help.smartsheet.com/articles/765675-work-with-gantt-chart)).
- **Field-type routing** (the canonical split, [Notion properties](https://www.notion.com/help/database-properties)): scalars (text/number/url/email/phone, single/multi-select, date, checkbox) edit **in-cell**; files/attachments and relations/rollups route to a **picker/panel**; computed/formula/created/updated are **read-only**; long text gets an **expand-to-panel** affordance.

**One write channel.** All of the above collapse onto a single optional callback the consumer supplies the headless way (the renderer owns the interaction, the module owns the mutation):

```ts
onPatch?(item: T, fields: Partial<T>): void   // the changed field(s) — PATCH /api/<resource>/<id>
```

This **subsumes** any prior per-view mutation callback — a board's drag-to-restatus is `onPatch(item, { [statusField]: target })`; an in-cell edit is `onPatch(item, { [field]: value })`; a calendar/gantt drag patches the date/range field(s). It is the **same per-field PATCH** the detail panel already uses (§Backend contract). A node-edge view's **relation-create** is a *sibling* channel (it creates a relation row, not a field patch) and node **position** is per-user view state (a separate persistence channel) — neither is an `onPatch`.

**Editability is declared, not hard-coded.** A view reads a per-field descriptor `{ kind: 'text'|'number'|'select'|'date'|'checkbox'|'textarea'|'tags'|'color'; options?; readOnly?(item) }` rendered through a `kind`-keyed dispatcher over the §Inline-edit-primitives. The `readOnly?(item)` predicate is the per-record gate — **status-gated immutability** (review-required / signed records) is enforced here and authoritatively at the API, deferred to the per-domain AgDR (e.g. ELN counter-sign — see Option E + trip-wire g).

**Optimistic + rollback** ([TanStack Query v5](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates)): `onMutate` → `cancelQueries` **first** → snapshot via `getQueryData` → `setQueryData` with a **field-merge** (`old => ({ ...old, [field]: value })`, not a whole-object replace) → return the snapshot; `onError` restores it; `onSettled` invalidates. Key off the generated/canonical query-key helpers so the optimistic write hits the same cache entry the list/detail reads register under. On save failure, **retain the dirty value + retry** — never silently revert (trip-wire e).

**Accessibility (editable grid).** In-cell editing follows the [W3C APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): `role=grid/row/gridcell`, a single roving tab stop with arrow-key cell navigation, **Enter/F2 enters the editor**, **Escape cancels** (restoring grid navigation), `aria-readonly=true` on non-editable cells. Satisfy [WCAG 2.1.1 Keyboard](https://www.w3.org/WAI/WCAG21/Understanding/keyboard.html) (navigate/edit/save/cancel all keyboard-operable) and [2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap.html). Make edit mode **visually distinct** from read mode to prevent accidental edits (NN/g). The tier-3 checklist (`fragments/checklists/inline-editing-auto-save-on-blur-direct-manipulation.md`) gains these in-view items.

### Composition with other paved-road AgDRs

- **[AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) (react-hook-form)** — per-field controlled inputs + validation; backend submit pattern.
- **[AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod)** — per-field validation schema reused for PATCH body.
- **[AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) (TanStack Query)** — `useMutation` per-field with optimistic updates.
- **[AgDR-0197](AgDR-0197-undo-redo-and-history-command-log-capability.md) (undo/redo)** — Ctrl+Z support.

### Settings / configuration surfaces (same axis, 2026-06-12 extension)

The save-semantics axis this AgDR fixes extends beyond record fields to **settings
surfaces** (the AgDR-0230 sections/settings archetype — preference panes, container
settings panels). The rule set, source-grounded:

1. **Apply-direct per control, no global Save/Cancel footer.** Imperative controls
   (toggles, segmented choices, selects — anything that _"behaves like a light
   switch"_) apply on interaction; text fields auto-save on blur via the same
   §Inline-edit-primitives. ([GitHub Primer — Saving](https://primer.style/ui-patterns/saving))
2. **Never mix save models in one surface.** A panel where some controls apply
   instantly while others wait behind a Save button is the documented anti-pattern
   (_"never mix save patterns in a single form"_, Primer). A dismissal affordance
   (X/Esc) over deferred edits silently discards them — the
   [NN/g Cancel-vs-Close](https://www.nngroup.com/articles/cancel-vs-close/)
   ambiguity; apply-direct dissolves it (nothing pending → X simply closes).
3. **Permission-widening and destructive scope changes get a dedicated
   confirmation, not a Save button.** Widening visibility/access (private →
   team/public) or deleting a container is a consequence-bearing change, treated
   like GitHub's repository Danger Zone (typed/explicit confirm on
   [visibility changes](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility))
   per [NN/g — Confirmation Dialogs](https://www.nngroup.com/articles/confirmation-dialog/)
   (confirm the consequential, never the routine). The destructive trigger itself
   is a **labeled** danger button (verb + optional icon), not a bare icon —
   icon-only controls are poorly recognized without text
   ([NN/g — Icon Usability](https://www.nngroup.com/articles/icon-usability/)) and
   destructive is where ambiguity costs most; icon-only is acceptable solely in
   compact toolbars with a tooltip, always backed by the confirmation.
4. **Scope limit — transactions keep explicit submit.** A form that CREATES an
   entity is a submission, not a setting; it keeps its primary action button. The
   same holds for **transactional prompt dialogs** — a modal that exists to capture
   one decision (a rename, a picker) and commit it is the transaction case of
   NN/g Cancel-vs-Close above, so it keeps Cancel + confirm — and for
   **content-artifact edits** (editing a sent message or published comment), where
   an explicit Update preserves the draft-vs-published boundary. This section
   governs editing existing configuration only.

### Trip-wires

- **(a) Migration from explicit-Save legacy modules**: per-module `hasEdit: false` flag (or equivalent) allows progressive rollout — modules can opt out of inline editing during migration. Track per-module flag; remove once all migrated.
- **(b) Save discoverability complaints**: if user feedback signals "I don't know my changes saved", increase indicator visibility (longer fade, more prominent badge); resist adding back an explicit Save button (regresses the pattern).
- **(c) Optimistic-update conflicts**: under high-collaboration domains (multi-user editing the same record), per-field version stamps + conflict banner. CRDT/OT (Option D) is the upgrade path if conflicts compound.
- **(d) Per-field audit-log volume**: every field blur emits an audit-log entry per [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md). High-edit-frequency records can generate substantial volume — debounce + coalesce same-field successive edits within a 5-min window before logging.
- **(e) Network failure resilience**: if a save fails (network drop), retain the dirty value in the input + show retry indicator. Don't silently revert.
- **(f) Complex compound fields**: rich-text, JSON, code blocks — these may need explicit Save (the in-place model degrades). Per-field opt-out via the primitive's `mode='explicit-save'` flag.

## Baseline & Deviations

**Baseline:** [Nielsen Norman Group — Direct Manipulation (Shneiderman 1983)](https://www.nngroup.com/articles/direct-manipulation/) — **Accessed:** 2026-05-29
**Archived:** https://web.archive.org/web/20260425014312/https://www.nngroup.com/articles/direct-manipulation/
**SourceTier:** independent-press
**Alignment:** Full

**Verified aspects:**
- Continuous representation: every editable value is rendered as an interactive input, not behind a mode switch.
- Physical actions: click-to-focus, type, blur-to-save — direct manipulation per Shneiderman.
- Reversible actions with visible feedback: per-field saving indicator + Ctrl+Z undo via [AgDR-0197](AgDR-0197-undo-redo-and-history-command-log-capability.md).
- Recognition over recall: the object IS the input; no separate edit-mode mental model.

## Artifacts

- This AgDR
- [Nielsen Norman Group — Direct Manipulation (Shneiderman 1983 retrospective)](https://www.nngroup.com/articles/direct-manipulation/) — independent-press SourceTier — primary HCI baseline
- [Notion — Intro to databases (inline value editing)](https://www.notion.com/help/intro-to-databases) — vendor-docs SourceTier — canonical SaaS-era pattern
- [Linear — Documentation](https://linear.app/docs) — vendor-docs SourceTier — issue-detail inline-edit peer
- [Airtable Help — Editing records](https://support.airtable.com/) — vendor-docs SourceTier — table-cell + record-detail inline editing peer
- [Coda — Database](https://help.coda.io/) — vendor-docs SourceTier — peer reference
- In-view / in-cell editing sources (the §"In-view / in-cell editing" routed model):
  - [Nielsen Norman Group — Data Tables](https://www.nngroup.com/articles/data-tables/) — independent-press — edit-in-place only for narrow tables; wide records → nonmodal panel; edit mode must look distinct
  - [W3C WAI-ARIA APG — Grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) — standards-body — editable-cell roles + roving tabindex + Enter/F2/Escape
  - [WCAG 2.1 — 2.1.1 Keyboard](https://www.w3.org/WAI/WCAG21/Understanding/keyboard.html) / [2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap.html) — standards-body
  - [TanStack Query — Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates) — vendor-docs — the onMutate/onError/onSettled rollback shape
  - [Notion — Database properties](https://www.notion.com/help/database-properties) — vendor-docs — the field-type → in-cell vs picker vs read-only routing
  - [Airtable grid](https://support.airtable.com/docs/airtable-grid-view) / [Airtable calendar](https://support.airtable.com/docs/getting-started-with-airtable-calendar-views) — vendor-docs — in-cell + expand-to-panel; calendar drag = date
  - [Smartsheet card view](https://help.smartsheet.com/articles/2302238-using-card-view-to-visualize-your-project) / [Smartsheet Gantt](https://help.smartsheet.com/articles/765675-work-with-gantt-chart) — vendor-docs — board drag rewrites the lane field; gantt edge/center-drag rewrites dates
  - [Linear — Board layout](https://linear.app/docs/board-layout) — vendor-docs — drag-to-restatus + keyboard equivalent; cards defer detail to peek/open
- Related AgDRs:
  - [AgDR-0048](AgDR-0048-react-hook-form-as-forms-library.md) — react-hook-form (per-field controlled inputs)
  - [AgDR-0065](AgDR-0065-zod-as-validation-library.md) — Zod (per-field PATCH validation)
  - [AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md) — TanStack Query (per-field useMutation optimistic updates)
  - [AgDR-0136](AgDR-0136-audit-logs-postgres-immutable-tamper-evident.md) — audit log (per-field blur audit volume — trip-wire d)
  - [AgDR-0197](AgDR-0197-undo-redo-and-history-command-log-capability.md) — undo/redo command log (Ctrl+Z support)
