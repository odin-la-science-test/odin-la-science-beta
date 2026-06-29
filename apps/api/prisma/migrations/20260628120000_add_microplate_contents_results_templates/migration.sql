-- CreateTable
CREATE TABLE "well_contents" (
    "id" BIGSERIAL NOT NULL,
    "wellId" BIGINT NOT NULL,
    "kind" VARCHAR(100) NOT NULL,
    "label" VARCHAR(255) NOT NULL,
    "color" VARCHAR(9),
    "concentration" DOUBLE PRECISION,
    "volume" DOUBLE PRECISION,
    "notes" TEXT,
    "organizationId" BIGINT NOT NULL,
    "createdById" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "well_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "well_results" (
    "id" BIGSERIAL NOT NULL,
    "wellId" BIGINT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "unit" VARCHAR(50),
    "recordedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organizationId" BIGINT NOT NULL,
    "createdById" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "well_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plate_templates" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "format" VARCHAR(20) NOT NULL,
    "layout" JSONB NOT NULL,
    "collectionId" BIGINT,
    "organizationId" BIGINT NOT NULL,
    "createdById" BIGINT,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "plate_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "well_contents_wellId_idx" ON "well_contents"("wellId");

-- CreateIndex
CREATE INDEX "well_contents_createdById_idx" ON "well_contents"("createdById");

-- CreateIndex
CREATE INDEX "well_results_wellId_idx" ON "well_results"("wellId");

-- CreateIndex
CREATE INDEX "well_results_createdById_idx" ON "well_results"("createdById");

-- CreateIndex
CREATE INDEX "plate_templates_organizationId_idx" ON "plate_templates"("organizationId");

-- CreateIndex
CREATE INDEX "plate_templates_organizationId_deletedAt_idx" ON "plate_templates"("organizationId", "deletedAt");

-- CreateIndex
CREATE INDEX "plate_templates_createdById_idx" ON "plate_templates"("createdById");

-- AddForeignKey
ALTER TABLE "well_contents" ADD CONSTRAINT "well_contents_wellId_fkey" FOREIGN KEY ("wellId") REFERENCES "wells"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "well_results" ADD CONSTRAINT "well_results_wellId_fkey" FOREIGN KEY ("wellId") REFERENCES "wells"("id") ON DELETE CASCADE ON UPDATE CASCADE;
