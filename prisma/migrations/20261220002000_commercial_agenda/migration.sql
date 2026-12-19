ALTER TABLE "clients" ADD COLUMN "followUpKind" "ClientNoteKind"
    CHECK ("followUpKind" IN ('CALL', 'VISIT'));
CREATE INDEX "clients_companyId_nextFollowUpAt_idx" ON "clients"("companyId", "nextFollowUpAt");
ALTER TABLE "push_subscriptions" ADD COLUMN "agendaDay" DATE;
