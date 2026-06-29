-- AlterTable
ALTER TABLE "archive_entries" ADD COLUMN     "deletedAt" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "signet_items" ADD COLUMN     "deletedAt" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "user_favorites" ADD COLUMN     "deletedAt" TIMESTAMPTZ;
