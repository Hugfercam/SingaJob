-- CreateEnum
CREATE TYPE "SiteAccessKind" AS ENUM ('READ_DRAFT', 'SAVE_DRAFT', 'READ_RESULT', 'REQUEST_REVIEW', 'REVIEW_RESULT');

-- CreateEnum
CREATE TYPE "SiteMoment" AS ENUM ('START', 'END');

-- CreateEnum
CREATE TYPE "SiteResult" AS ENUM ('COMPATIBLE', 'OUTSIDE', 'INCONCLUSIVE', 'UNVERIFIED');

-- CreateTable
CREATE TABLE "site_policies" (
    "companyId" TEXT NOT NULL,
    "draft" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_policies_pkey" PRIMARY KEY ("companyId")
);

-- CreateTable
CREATE TABLE "site_privacy_access" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "kind" "SiteAccessKind" NOT NULL,
    "revision" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_privacy_access_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_references" (
    "projectId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "radiusMeters" INTEGER NOT NULL,
    "validatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_references_pkey" PRIMARY KEY ("projectId")
);

-- CreateTable
CREATE TABLE "site_checks" (
    "id" TEXT NOT NULL,
    "workOrderId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "moment" "SiteMoment" NOT NULL,
    "result" "SiteResult" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "policyRevision" INTEGER NOT NULL,
    "reviewRequestedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "site_checks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "site_privacy_access_companyId_createdAt_idx" ON "site_privacy_access"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "site_privacy_access_expiresAt_idx" ON "site_privacy_access"("expiresAt");

-- CreateIndex
CREATE INDEX "site_checks_workerId_occurredAt_idx" ON "site_checks"("workerId", "occurredAt");

-- CreateIndex
CREATE INDEX "site_checks_expiresAt_idx" ON "site_checks"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "site_checks_workOrderId_moment_key" ON "site_checks"("workOrderId", "moment");

-- AddForeignKey
ALTER TABLE "site_policies" ADD CONSTRAINT "site_policies_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_privacy_access" ADD CONSTRAINT "site_privacy_access_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_references" ADD CONSTRAINT "site_references_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_checks" ADD CONSTRAINT "site_checks_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "work_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_checks" ADD CONSTRAINT "site_checks_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Solo la obra tiene coordenadas. El radio debe ser positivo.
ALTER TABLE "site_references" ADD CONSTRAINT "site_reference_valid" CHECK (
  "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180 AND "radiusMeters" > 0
);
ALTER TABLE "site_checks" ADD CONSTRAINT "site_check_retention" CHECK ("expiresAt" > "occurredAt");
