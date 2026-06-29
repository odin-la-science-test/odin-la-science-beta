-- CreateEnum
CREATE TYPE "NotebookBlockType" AS ENUM ('PROJECT', 'MISSION', 'MANIP', 'OBJECTIVE', 'PRINCIPLE', 'MATERIAL', 'RESULT', 'DISCUSSION', 'CONCLUSION');

-- CreateTable
CREATE TABLE "notebook_blocks" (
    "id" BIGSERIAL NOT NULL,
    "entryId" BIGINT NOT NULL,
    "type" "NotebookBlockType" NOT NULL,
    "number" INTEGER NOT NULL DEFAULT 0,
    "label" VARCHAR(255),
    "content" TEXT,
    "x" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "y" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "width" DOUBLE PRECISION NOT NULL DEFAULT 320,
    "height" DOUBLE PRECISION NOT NULL DEFAULT 200,
    "organizationId" BIGINT NOT NULL,
    "createdById" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notebook_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notebook_block_links" (
    "id" BIGSERIAL NOT NULL,
    "entryId" BIGINT NOT NULL,
    "sourceBlockId" BIGINT NOT NULL,
    "targetBlockId" BIGINT NOT NULL,
    "label" VARCHAR(255),
    "organizationId" BIGINT NOT NULL,
    "createdById" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notebook_block_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notebook_material_usages" (
    "id" BIGSERIAL NOT NULL,
    "blockId" BIGINT NOT NULL,
    "inventoryItemId" BIGINT NOT NULL,
    "itemName" VARCHAR(255) NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" VARCHAR(50),
    "organizationId" BIGINT NOT NULL,
    "createdById" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notebook_material_usages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notebook_blocks_entryId_idx" ON "notebook_blocks"("entryId");

-- CreateIndex
CREATE INDEX "notebook_blocks_createdById_idx" ON "notebook_blocks"("createdById");

-- CreateIndex
CREATE INDEX "notebook_block_links_entryId_idx" ON "notebook_block_links"("entryId");

-- CreateIndex
CREATE INDEX "notebook_material_usages_blockId_idx" ON "notebook_material_usages"("blockId");

-- CreateIndex
CREATE INDEX "notebook_material_usages_inventoryItemId_idx" ON "notebook_material_usages"("inventoryItemId");

-- AddForeignKey
ALTER TABLE "notebook_blocks" ADD CONSTRAINT "notebook_blocks_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "notebook_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_block_links" ADD CONSTRAINT "notebook_block_links_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "notebook_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_block_links" ADD CONSTRAINT "notebook_block_links_sourceBlockId_fkey" FOREIGN KEY ("sourceBlockId") REFERENCES "notebook_blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_block_links" ADD CONSTRAINT "notebook_block_links_targetBlockId_fkey" FOREIGN KEY ("targetBlockId") REFERENCES "notebook_blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_material_usages" ADD CONSTRAINT "notebook_material_usages_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "notebook_blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
