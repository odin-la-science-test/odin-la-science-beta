-- CreateTable
CREATE TABLE "pdf_documents" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "storedFilename" VARCHAR(255) NOT NULL,
    "size" BIGINT NOT NULL,
    "pageCount" INTEGER NOT NULL,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "pdf_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pdf_documents_ownerId_idx" ON "pdf_documents"("ownerId");

-- CreateIndex
CREATE INDEX "pdf_documents_ownerId_deletedAt_idx" ON "pdf_documents"("ownerId", "deletedAt");
