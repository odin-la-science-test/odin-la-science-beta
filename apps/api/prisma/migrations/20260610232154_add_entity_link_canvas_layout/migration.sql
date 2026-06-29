-- CreateTable
CREATE TABLE "entity_links" (
    "id" BIGSERIAL NOT NULL,
    "sourceType" VARCHAR(255) NOT NULL,
    "sourceId" BIGINT NOT NULL,
    "targetType" VARCHAR(255) NOT NULL,
    "targetId" BIGINT NOT NULL,
    "linkType" VARCHAR(60) NOT NULL,
    "metadata" JSONB,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "entity_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canvas_layouts" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "canvasKey" VARCHAR(255) NOT NULL,
    "entityType" VARCHAR(255) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "canvas_layouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "entity_links_ownerId_idx" ON "entity_links"("ownerId");

-- CreateIndex
CREATE INDEX "entity_links_ownerId_deletedAt_idx" ON "entity_links"("ownerId", "deletedAt");

-- CreateIndex
CREATE INDEX "entity_links_sourceType_sourceId_idx" ON "entity_links"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "entity_links_targetType_targetId_idx" ON "entity_links"("targetType", "targetId");

-- CreateIndex
CREATE UNIQUE INDEX "entity_links_sourceType_sourceId_targetType_targetId_linkTy_key" ON "entity_links"("sourceType", "sourceId", "targetType", "targetId", "linkType");

-- CreateIndex
CREATE INDEX "canvas_layouts_userId_canvasKey_idx" ON "canvas_layouts"("userId", "canvasKey");

-- CreateIndex
CREATE UNIQUE INDEX "canvas_layouts_userId_canvasKey_entityType_entityId_key" ON "canvas_layouts"("userId", "canvasKey", "entityType", "entityId");
