-- CreateEnum
CREATE TYPE "SignatureMeaning" AS ENUM ('AUTHORED', 'REVIEWED', 'APPROVED');

-- CreateTable
CREATE TABLE "signature_manifest" (
    "id" BIGSERIAL NOT NULL,
    "organization_id" BIGINT NOT NULL,
    "signer_user_id" BIGINT,
    "printed_name" VARCHAR(511) NOT NULL,
    "signed_at_utc" TIMESTAMPTZ NOT NULL,
    "meaning" "SignatureMeaning" NOT NULL,
    "record_type" VARCHAR(64) NOT NULL,
    "record_id" BIGINT NOT NULL,
    "record_content_hash" BYTEA NOT NULL,
    "reauth_method" VARCHAR(16) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "signature_manifest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "signature_manifest_organization_id_idx" ON "signature_manifest"("organization_id");

-- CreateIndex
CREATE INDEX "signature_manifest_record_type_record_id_idx" ON "signature_manifest"("record_type", "record_id");

-- AddForeignKey
ALTER TABLE "signature_manifest" ADD CONSTRAINT "signature_manifest_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signature_manifest" ADD CONSTRAINT "signature_manifest_signer_user_id_fkey" FOREIGN KEY ("signer_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
