-- AgDR-LOCAL-0046 Stage 0: open `source` provenance discriminator on ViralStrain.
-- Existing rows backfill to 'virodb' (the only origin so far) via the column DEFAULT.
-- The single-column externalId unique becomes a composite [source, externalId] so the
-- same accession can co-exist across sources (a future ICTV/VMR set, org contributions).

-- DropIndex
DROP INDEX "viral_strains_externalId_key";

-- AlterTable
ALTER TABLE "viral_strains" ADD COLUMN     "source" VARCHAR(64) NOT NULL DEFAULT 'virodb';

-- CreateIndex
CREATE UNIQUE INDEX "viral_strains_source_externalId_key" ON "viral_strains"("source", "externalId");
