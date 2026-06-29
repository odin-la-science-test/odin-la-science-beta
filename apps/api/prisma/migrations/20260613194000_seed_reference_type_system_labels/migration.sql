-- #285 — Seed the six common reference TYPE values as **system labels** so the
-- references editor (<LabelSelect module="references" category="TYPE">) and the
-- filter (useLabels('references','TYPE')) share one source of truth and the TYPE
-- filter is populated (it was permanently empty — no labels existed anywhere).
--
-- System labels carry ownerId = NULL + isSystem = true: visible to every user
-- (label.service: `OR [{ isSystem: true }, { ownerId: userId }]`), not user-deletable.
-- Values match the CrossRef typeMap output in reference-editor.tsx and the i18n keys
-- in references/types.ts (getReferenceTypeLabelKey). Users may still add their own
-- types via the LabelSelect '+' affordance (those rows get a real ownerId).
--
-- Idempotent within a fresh DB (migrate reset/deploy applies once on an empty table).
INSERT INTO "labels" ("module", "category", "value", "isSystem", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('references', 'TYPE', 'ARTICLE', true, 1, now(), now()),
  ('references', 'TYPE', 'BOOK', true, 2, now(), now()),
  ('references', 'TYPE', 'THESIS', true, 3, now(), now()),
  ('references', 'TYPE', 'REPORT', true, 4, now(), now()),
  ('references', 'TYPE', 'PREPRINT', true, 5, now(), now()),
  ('references', 'TYPE', 'OTHER', true, 6, now(), now());
