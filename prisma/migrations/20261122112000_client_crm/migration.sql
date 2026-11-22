-- CreateEnum
CREATE TYPE "ClientStatus" AS ENUM ('POTENTIAL', 'ACTIVE', 'INACTIVE', 'LOST');

-- CreateEnum
CREATE TYPE "ClientType" AS ENUM ('PARTICULAR', 'COMPANY', 'COMMUNITY', 'ADMIN');

-- CreateEnum
CREATE TYPE "ClientNoteKind" AS ENUM ('NOTE', 'CALL', 'VISIT', 'EMAIL', 'WHATSAPP');

-- AlterTable
ALTER TABLE "clients"
  ADD COLUMN "status" "ClientStatus" NOT NULL DEFAULT 'POTENTIAL',
  ADD COLUMN "type" "ClientType" NOT NULL DEFAULT 'PARTICULAR',
  ADD COLUMN "nif" TEXT,
  ADD COLUMN "source" TEXT,
  ADD COLUMN "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "contactName" TEXT,
  ADD COLUMN "contactRole" TEXT,
  ADD COLUMN "contactPhone" TEXT,
  ADD COLUMN "ownerId" TEXT,
  ADD COLUMN "lastContactAt" TIMESTAMP(3),
  ADD COLUMN "nextFollowUpAt" TIMESTAMP(3);

-- Los clientes que ya tenían obra pasan a activos: no son potenciales.
UPDATE "clients" SET "status" = 'ACTIVE'
WHERE "id" IN (SELECT DISTINCT "clientId" FROM "projects");

-- CreateIndex
CREATE INDEX "clients_companyId_status_idx" ON "clients"("companyId", "status");

-- CreateIndex
CREATE INDEX "clients_companyId_lastContactAt_idx" ON "clients"("companyId", "lastContactAt");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "client_notes" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "kind" "ClientNoteKind" NOT NULL DEFAULT 'NOTE',
    "body" TEXT NOT NULL,
    "authorId" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "client_notes_clientId_occurredAt_idx" ON "client_notes"("clientId", "occurredAt");

-- AddForeignKey
ALTER TABLE "client_notes" ADD CONSTRAINT "client_notes_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;