-- AlterTable
ALTER TABLE "bacteria" ADD COLUMN     "collectionId" BIGINT,
ADD COLUMN     "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "deletedAt" TIMESTAMPTZ,
ADD COLUMN     "organizationId" BIGINT,
ADD COLUMN     "source" VARCHAR(64) NOT NULL DEFAULT 'curated',
ADD COLUMN     "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "fungi" ADD COLUMN     "collectionId" BIGINT,
ADD COLUMN     "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "deletedAt" TIMESTAMPTZ,
ADD COLUMN     "organizationId" BIGINT,
ADD COLUMN     "source" VARCHAR(64) NOT NULL DEFAULT 'curated',
ADD COLUMN     "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "viral_strains" ADD COLUMN     "collectionId" BIGINT,
ADD COLUMN     "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "deletedAt" TIMESTAMPTZ,
ADD COLUMN     "organizationId" BIGINT,
ADD COLUMN     "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "bacteria_organizationId_idx" ON "bacteria"("organizationId");

-- CreateIndex
CREATE INDEX "bacteria_collectionId_idx" ON "bacteria"("collectionId");

-- CreateIndex
CREATE INDEX "bacteria_organizationId_deletedAt_idx" ON "bacteria"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "fungi_organizationId_idx" ON "fungi"("organizationId");

-- CreateIndex
CREATE INDEX "fungi_collectionId_idx" ON "fungi"("collectionId");

-- CreateIndex
CREATE INDEX "fungi_organizationId_deletedAt_idx" ON "fungi"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "viral_strains_organizationId_idx" ON "viral_strains"("organizationId");

-- CreateIndex
CREATE INDEX "viral_strains_collectionId_idx" ON "viral_strains"("collectionId");

-- CreateIndex
CREATE INDEX "viral_strains_organizationId_deletedAt_idx" ON "viral_strains"("organizationId", "deletedAt");

-- AddForeignKey
ALTER TABLE "bacteria" ADD CONSTRAINT "bacteria_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fungi" ADD CONSTRAINT "fungi_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viral_strains" ADD CONSTRAINT "viral_strains_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

