-- CreateTable: labels - labels système et utilisateur pour modules/catégories
CREATE TABLE "labels" (
    "id" BIGSERIAL NOT NULL,
    "module" VARCHAR(100) NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "color" VARCHAR(20),
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "ownerId" BIGINT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "labels_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "labels_module_category_idx" ON "labels"("module", "category");

-- CreateIndex
CREATE INDEX "labels_ownerId_idx" ON "labels"("ownerId");
