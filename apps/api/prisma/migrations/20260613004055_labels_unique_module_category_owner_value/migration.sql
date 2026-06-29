-- AgDR-0204 (#228): a label value is unique within a (module, category) namespace
-- per owner. ownerId is part of the key so distinct users may reuse a value;
-- Postgres NULLS-DISTINCT lets seeded system rows (ownerId NULL) coexist.
CREATE UNIQUE INDEX "labels_module_category_ownerId_value_key" ON "labels"("module", "category", "ownerId", "value");
