ALTER TABLE "client_notes" ADD COLUMN "quoteId" TEXT;
CREATE INDEX "client_notes_quoteId_occurredAt_idx" ON "client_notes"("quoteId", "occurredAt");
ALTER TABLE "client_notes" ADD CONSTRAINT "client_notes_companyId_clientId_quoteId_fkey"
  FOREIGN KEY ("companyId", "clientId", "quoteId")
  REFERENCES "quotes"("companyId", "clientId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;
