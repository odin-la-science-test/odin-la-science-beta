-- agdr-skip-rule:expand-contract-isolation
-- Org-owned lab records foundation (AgDR-LOCAL-0038): moves ownership of the
-- lab/compliance models from User.ownerId to Organization.organizationId
-- (+ createdById) in one atomic cutover. Expand+contract in a single migration
-- is deliberate: zero production users (build-phase), the rename is a single
-- transactional DDL batch, and a two-phase split would leave a window where
-- neither scoping column is enforceable. Landed on main via #493.
-- DropIndex
DROP INDEX IF EXISTS "budgets_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "budgets_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "cell_counts_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "cell_counts_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "cell_cultures_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "cell_cultures_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "equipment_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "equipment_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "inventory_items_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "inventory_items_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "micro_plates_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "micro_plates_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "notebook_entries_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "notebook_entries_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "notebooks_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "notebooks_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "out_of_spec_alerts_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "out_of_spec_alerts_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "phylo_trees_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "phylo_trees_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "projects_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "projects_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "quality_validations_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "quality_validations_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "standard_procedures_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "standard_procedures_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "storage_locations_ownerId_code_key";

-- DropIndex
DROP INDEX IF EXISTS "storage_locations_ownerId_idx";

-- DropIndex
DROP INDEX IF EXISTS "suppliers_ownerId_deletedAt_idx";

-- DropIndex
DROP INDEX IF EXISTS "suppliers_ownerId_idx";

-- AlterTable
ALTER TABLE "budget_expenses" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "budgets" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "cell_counts" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "cell_culture_cryo_samples" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "cell_culture_passages" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "cell_cultures" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "character_traits" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "equipment" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "inventory_items" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "medium_changes" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "micro_plates" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "node_traits" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "notebook_entries" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "notebooks" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "out_of_spec_alerts" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "phylo_nodes" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "phylo_trees" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "project_experiments" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "project_milestones" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "projects" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "quality_validations" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "standard_procedures" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "storage_locations" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "supplier_contacts" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "suppliers" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "wells" DROP COLUMN "ownerId",
ADD COLUMN     "createdById" BIGINT,
ADD COLUMN     "organizationId" BIGINT NOT NULL;

-- CreateIndex
CREATE INDEX "budget_expenses_createdById_idx" ON "budget_expenses"("createdById");

-- CreateIndex
CREATE INDEX "budgets_organizationId_idx" ON "budgets"("organizationId");

-- CreateIndex
CREATE INDEX "budgets_organizationId_deletedAt_idx" ON "budgets"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "budgets_createdById_idx" ON "budgets"("createdById");

-- CreateIndex
CREATE INDEX "cell_counts_organizationId_idx" ON "cell_counts"("organizationId");

-- CreateIndex
CREATE INDEX "cell_counts_organizationId_deletedAt_idx" ON "cell_counts"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "cell_counts_createdById_idx" ON "cell_counts"("createdById");

-- CreateIndex
CREATE INDEX "cell_culture_cryo_samples_createdById_idx" ON "cell_culture_cryo_samples"("createdById");

-- CreateIndex
CREATE INDEX "cell_culture_passages_createdById_idx" ON "cell_culture_passages"("createdById");

-- CreateIndex
CREATE INDEX "cell_cultures_organizationId_idx" ON "cell_cultures"("organizationId");

-- CreateIndex
CREATE INDEX "cell_cultures_organizationId_deletedAt_idx" ON "cell_cultures"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "cell_cultures_createdById_idx" ON "cell_cultures"("createdById");

-- CreateIndex
CREATE INDEX "character_traits_createdById_idx" ON "character_traits"("createdById");

-- CreateIndex
CREATE INDEX "equipment_organizationId_idx" ON "equipment"("organizationId");

-- CreateIndex
CREATE INDEX "equipment_organizationId_deletedAt_idx" ON "equipment"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "equipment_createdById_idx" ON "equipment"("createdById");

-- CreateIndex
CREATE INDEX "inventory_items_organizationId_idx" ON "inventory_items"("organizationId");

-- CreateIndex
CREATE INDEX "inventory_items_organizationId_deletedAt_idx" ON "inventory_items"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "inventory_items_createdById_idx" ON "inventory_items"("createdById");

-- CreateIndex
CREATE INDEX "medium_changes_createdById_idx" ON "medium_changes"("createdById");

-- CreateIndex
CREATE INDEX "micro_plates_organizationId_idx" ON "micro_plates"("organizationId");

-- CreateIndex
CREATE INDEX "micro_plates_organizationId_deletedAt_idx" ON "micro_plates"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "micro_plates_createdById_idx" ON "micro_plates"("createdById");

-- CreateIndex
CREATE INDEX "node_traits_createdById_idx" ON "node_traits"("createdById");

-- CreateIndex
CREATE INDEX "notebook_entries_organizationId_idx" ON "notebook_entries"("organizationId");

-- CreateIndex
CREATE INDEX "notebook_entries_organizationId_deletedAt_idx" ON "notebook_entries"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "notebook_entries_createdById_idx" ON "notebook_entries"("createdById");

-- CreateIndex
CREATE INDEX "notebooks_organizationId_idx" ON "notebooks"("organizationId");

-- CreateIndex
CREATE INDEX "notebooks_organizationId_deletedAt_idx" ON "notebooks"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "notebooks_createdById_idx" ON "notebooks"("createdById");

-- CreateIndex
CREATE INDEX "out_of_spec_alerts_organizationId_idx" ON "out_of_spec_alerts"("organizationId");

-- CreateIndex
CREATE INDEX "out_of_spec_alerts_organizationId_deletedAt_idx" ON "out_of_spec_alerts"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "out_of_spec_alerts_createdById_idx" ON "out_of_spec_alerts"("createdById");

-- CreateIndex
CREATE INDEX "phylo_nodes_createdById_idx" ON "phylo_nodes"("createdById");

-- CreateIndex
CREATE INDEX "phylo_trees_organizationId_idx" ON "phylo_trees"("organizationId");

-- CreateIndex
CREATE INDEX "phylo_trees_organizationId_deletedAt_idx" ON "phylo_trees"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "phylo_trees_createdById_idx" ON "phylo_trees"("createdById");

-- CreateIndex
CREATE INDEX "project_experiments_createdById_idx" ON "project_experiments"("createdById");

-- CreateIndex
CREATE INDEX "project_milestones_createdById_idx" ON "project_milestones"("createdById");

-- CreateIndex
CREATE INDEX "projects_organizationId_idx" ON "projects"("organizationId");

-- CreateIndex
CREATE INDEX "projects_organizationId_deletedAt_idx" ON "projects"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "projects_createdById_idx" ON "projects"("createdById");

-- CreateIndex
CREATE INDEX "quality_validations_organizationId_idx" ON "quality_validations"("organizationId");

-- CreateIndex
CREATE INDEX "quality_validations_organizationId_deletedAt_idx" ON "quality_validations"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "quality_validations_createdById_idx" ON "quality_validations"("createdById");

-- CreateIndex
CREATE INDEX "standard_procedures_organizationId_idx" ON "standard_procedures"("organizationId");

-- CreateIndex
CREATE INDEX "standard_procedures_organizationId_deletedAt_idx" ON "standard_procedures"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "standard_procedures_createdById_idx" ON "standard_procedures"("createdById");

-- CreateIndex
CREATE INDEX "storage_locations_organizationId_idx" ON "storage_locations"("organizationId");

-- CreateIndex
CREATE INDEX "storage_locations_createdById_idx" ON "storage_locations"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "storage_locations_organizationId_code_key" ON "storage_locations"("organizationId", "code");

-- CreateIndex
CREATE INDEX "supplier_contacts_createdById_idx" ON "supplier_contacts"("createdById");

-- CreateIndex
CREATE INDEX "suppliers_organizationId_idx" ON "suppliers"("organizationId");

-- CreateIndex
CREATE INDEX "suppliers_organizationId_deletedAt_idx" ON "suppliers"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "suppliers_createdById_idx" ON "suppliers"("createdById");

-- CreateIndex
CREATE INDEX "wells_createdById_idx" ON "wells"("createdById");
