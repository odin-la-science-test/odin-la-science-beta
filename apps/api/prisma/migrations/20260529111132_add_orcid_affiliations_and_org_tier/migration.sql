-- CreateEnum
CREATE TYPE "OrgTier" AS ENUM ('FREE', 'PRO');

-- CreateEnum
CREATE TYPE "OrgDiscount" AS ENUM ('STANDARD', 'EDUCATION', 'BETA');

-- CreateEnum
CREATE TYPE "AffiliationType" AS ENUM ('EDUCATION', 'EMPLOYMENT');

-- AlterEnum
ALTER TYPE "MemberRole" ADD VALUE 'OWNER';

-- AlterTable
ALTER TABLE "budget_expenses" ADD COLUMN     "deletedAt" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "internal_mail_threads" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "discount" "OrgDiscount" NOT NULL DEFAULT 'STANDARD',
ADD COLUMN     "tier" "OrgTier" NOT NULL DEFAULT 'FREE';

-- AlterTable
ALTER TABLE "reference_collections" ADD COLUMN     "deletedAt" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "watch_alerts" ALTER COLUMN "keywords" DROP DEFAULT,
ALTER COLUMN "sources" DROP DEFAULT;

-- CreateTable
CREATE TABLE "user_affiliations" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "type" "AffiliationType" NOT NULL,
    "organizationName" VARCHAR(500) NOT NULL,
    "rorId" VARCHAR(50),
    "roleTitle" VARCHAR(255),
    "departmentName" VARCHAR(500),
    "startDate" DATE,
    "endDate" DATE,
    "url" VARCHAR(500),
    "verifiedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_affiliations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_affiliations_userId_idx" ON "user_affiliations"("userId");

-- CreateIndex
CREATE INDEX "user_affiliations_type_idx" ON "user_affiliations"("type");

-- CreateIndex
CREATE INDEX "user_affiliations_rorId_idx" ON "user_affiliations"("rorId");

-- CreateIndex
CREATE INDEX "reference_collections_ownerId_deletedAt_idx" ON "reference_collections"("ownerId", "deletedAt");

-- AddForeignKey
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_affiliations" ADD CONSTRAINT "user_affiliations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
