-- CreateEnum
CREATE TYPE "ViralGenomeComposition" AS ENUM ('DS_DNA', 'SS_DNA', 'DS_RNA', 'SS_RNA_POSITIVE', 'SS_RNA_NEGATIVE', 'SS_RNA_RT', 'DS_DNA_RT');

-- CreateEnum
CREATE TYPE "ViralRank" AS ENUM ('REALM', 'SUBREALM', 'KINGDOM', 'SUBKINGDOM', 'PHYLUM', 'SUBPHYLUM', 'CLASS', 'SUBCLASS', 'ORDER', 'SUBORDER', 'FAMILY', 'SUBFAMILY', 'GENUS', 'SUBGENUS', 'SPECIES');

-- CreateTable
CREATE TABLE "viral_taxa" (
    "id" BIGSERIAL NOT NULL,
    "scientificName" VARCHAR(255) NOT NULL,
    "rank" "ViralRank",
    "genomeComposition" "ViralGenomeComposition",
    "realm" VARCHAR(255),
    "subrealm" VARCHAR(255),
    "kingdom" VARCHAR(255),
    "subkingdom" VARCHAR(255),
    "phylum" VARCHAR(255),
    "subphylum" VARCHAR(255),
    "class" VARCHAR(255),
    "subclass" VARCHAR(255),
    "order" VARCHAR(255),
    "suborder" VARCHAR(255),
    "family" VARCHAR(255),
    "subfamily" VARCHAR(255),
    "genus" VARCHAR(255),
    "subgenus" VARCHAR(255),
    "species" VARCHAR(255),

    CONSTRAINT "viral_taxa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viral_strains" (
    "id" BIGSERIAL NOT NULL,
    "externalId" VARCHAR(255) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "taxonId" BIGINT NOT NULL,
    "vector" VARCHAR(255),
    "segmentCount" INTEGER,
    "hostRange" TEXT[],
    "genbankAccessions" TEXT[],
    "pdbStructureIds" TEXT[],
    "uniprotAccessions" TEXT[],

    CONSTRAINT "viral_strains_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "viral_taxa_scientificName_idx" ON "viral_taxa"("scientificName");

-- CreateIndex
CREATE UNIQUE INDEX "viral_strains_externalId_key" ON "viral_strains"("externalId");

-- CreateIndex
CREATE INDEX "viral_strains_taxonId_idx" ON "viral_strains"("taxonId");

-- AddForeignKey
ALTER TABLE "viral_strains" ADD CONSTRAINT "viral_strains_taxonId_fkey" FOREIGN KEY ("taxonId") REFERENCES "viral_taxa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
