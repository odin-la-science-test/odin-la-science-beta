-- AlterTable: Well - viability + condition
ALTER TABLE "wells" ADD COLUMN "viability" DOUBLE PRECISION,
                    ADD COLUMN "condition" VARCHAR(255);

-- AlterTable: PhyloTree - drawingMode
CREATE TYPE "PhyloDrawingMode" AS ENUM ('CONVENTIONAL', 'CLADOGRAM', 'PHENOGRAM');
ALTER TABLE "phylo_trees" ADD COLUMN "drawingMode" "PhyloDrawingMode" NOT NULL DEFAULT 'CONVENTIONAL';

-- CreateTable: character_traits
CREATE TABLE "character_traits" (
    "id" BIGSERIAL NOT NULL,
    "treeId" BIGINT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "character_traits_pkey" PRIMARY KEY ("id")
);

-- CreateTable: node_traits
CREATE TABLE "node_traits" (
    "id" BIGSERIAL NOT NULL,
    "nodeId" BIGINT NOT NULL,
    "traitId" BIGINT NOT NULL,
    "value" VARCHAR(255),
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "node_traits_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey: character_traits -> phylo_trees
ALTER TABLE "character_traits" ADD CONSTRAINT "character_traits_treeId_fkey"
    FOREIGN KEY ("treeId") REFERENCES "phylo_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: node_traits -> phylo_nodes
ALTER TABLE "node_traits" ADD CONSTRAINT "node_traits_nodeId_fkey"
    FOREIGN KEY ("nodeId") REFERENCES "phylo_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey: node_traits -> character_traits
ALTER TABLE "node_traits" ADD CONSTRAINT "node_traits_traitId_fkey"
    FOREIGN KEY ("traitId") REFERENCES "character_traits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- UniqueConstraint: node_traits
CREATE UNIQUE INDEX "node_traits_nodeId_traitId_key" ON "node_traits"("nodeId", "traitId");

-- AlterTable: budgets - linkedProjectId + categoryBudgetCaps
ALTER TABLE "budgets" ADD COLUMN "linkedProjectId" BIGINT,
                      ADD COLUMN "categoryBudgetCaps" JSONB NOT NULL DEFAULT '{}';

-- AlterTable: cell_cultures - confluence fields
ALTER TABLE "cell_cultures" ADD COLUMN "confluencePercent" DOUBLE PRECISION,
                             ADD COLUMN "nextPassageDate" TIMESTAMPTZ,
                             ADD COLUMN "flaskCount" INTEGER,
                             ADD COLUMN "incubatorId" BIGINT;

-- CreateTable: medium_changes
CREATE TABLE "medium_changes" (
    "id" BIGSERIAL NOT NULL,
    "cultureId" BIGINT NOT NULL,
    "changedAt" TIMESTAMPTZ NOT NULL,
    "mediumType" VARCHAR(255),
    "volume" DOUBLE PRECISION,
    "performedBy" VARCHAR(255),
    "notes" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "medium_changes_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey: medium_changes -> cell_cultures
ALTER TABLE "medium_changes" ADD CONSTRAINT "medium_changes_cultureId_fkey"
    FOREIGN KEY ("cultureId") REFERENCES "cell_cultures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateEnum: NotebookEntryTemplate
CREATE TYPE "NotebookEntryTemplate" AS ENUM ('PROTOCOL', 'OBSERVATION', 'RESULT', 'BLANK');

-- CreateEnum: NotebookEntryStatus
CREATE TYPE "NotebookEntryStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'SIGNED');

-- CreateEnum: AlertPriority
CREATE TYPE "AlertPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- AlterTable: notebook_entries - lifecycle fields
ALTER TABLE "notebook_entries"
    ADD COLUMN "template" "NotebookEntryTemplate" NOT NULL DEFAULT 'BLANK',
    ADD COLUMN "status" "NotebookEntryStatus" NOT NULL DEFAULT 'DRAFT',
    ADD COLUMN "signedBy" BIGINT,
    ADD COLUMN "signedAt" TIMESTAMPTZ,
    ADD COLUMN "counterSignedBy" BIGINT,
    ADD COLUMN "counterSignedAt" TIMESTAMPTZ,
    ADD COLUMN "projectId" BIGINT,
    ADD COLUMN "assigneeId" BIGINT,
    ADD COLUMN "alertPriority" "AlertPriority",
    ADD COLUMN "dueDate" TIMESTAMPTZ,
    ADD COLUMN "linkedEquipmentIds" JSONB;

-- CreateEnum: KanbanStatus
CREATE TYPE "KanbanStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');

-- AlterTable: project_experiments - kanbanStatus
ALTER TABLE "project_experiments" ADD COLUMN "kanbanStatus" "KanbanStatus" NOT NULL DEFAULT 'TODO';

-- CreateEnum: WatchFrequency
CREATE TYPE "WatchFrequency" AS ENUM ('DAILY', 'WEEKLY');

-- CreateTable: watch_alerts
CREATE TABLE "watch_alerts" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "keywords" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "sources" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "frequency" "WatchFrequency" NOT NULL DEFAULT 'WEEKLY',
    "lastRunAt" TIMESTAMPTZ,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "watch_alerts_pkey" PRIMARY KEY ("id")
);
