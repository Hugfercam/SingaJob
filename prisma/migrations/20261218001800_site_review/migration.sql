-- CreateEnum
CREATE TYPE "SiteReason" AS ENUM ('INDOORS', 'REFERENCE', 'NO_SIGNAL', 'OTHER');

-- CreateEnum
CREATE TYPE "SiteResolution" AS ENUM ('DISREGARD', 'CONFIRM');

-- AlterTable
ALTER TABLE "site_privacy_access" ADD COLUMN     "checkId" TEXT;

-- AlterTable
ALTER TABLE "site_checks" ADD COLUMN     "reason" "SiteReason",
ADD COLUMN     "resolution" "SiteResolution";
