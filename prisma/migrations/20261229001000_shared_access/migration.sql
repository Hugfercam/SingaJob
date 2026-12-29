ALTER TABLE "users" ADD COLUMN "accessVersion" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "auth_attempts" (
  "digest" CHAR(64) PRIMARY KEY,
  "attempts" INTEGER NOT NULL CHECK ("attempts" > 0),
  "revision" UUID NOT NULL,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "auth_attempts_expiresAt_idx" ON "auth_attempts"("expiresAt");
