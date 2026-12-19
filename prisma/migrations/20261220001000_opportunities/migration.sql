CREATE TYPE "OpportunityStage" AS ENUM ('POTENTIAL', 'CONTACTED', 'QUOTED', 'NEGOTIATING', 'WON', 'LOST');

CREATE TABLE "opportunities" (
    "id" UUID PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "quoteId" TEXT,
    "title" VARCHAR(120) NOT NULL,
    "estimateCents" INTEGER CHECK ("estimateCents" >= 0),
    "stage" "OpportunityStage" NOT NULL DEFAULT 'POTENTIAL',
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX "clients_companyId_id_key" ON "clients"("companyId", "id");
CREATE UNIQUE INDEX "quotes_companyId_clientId_id_key" ON "quotes"("companyId", "clientId", "id");
CREATE INDEX "opportunities_companyId_stage_idx" ON "opportunities"("companyId", "stage");
CREATE UNIQUE INDEX "opportunities_companyId_clientId_quoteId_key" ON "opportunities"("companyId", "clientId", "quoteId");

ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_companyId_clientId_fkey"
    FOREIGN KEY ("companyId", "clientId") REFERENCES "clients"("companyId", "id") ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_companyId_clientId_quoteId_fkey"
    FOREIGN KEY ("companyId", "clientId", "quoteId") REFERENCES "quotes"("companyId", "clientId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;
