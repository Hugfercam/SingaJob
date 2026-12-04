-- AlterTable
ALTER TABLE "companies" ADD COLUMN "betaAdmittedAt" TIMESTAMP(3);

-- Las empresas que ya exist?an se consideran admitidas: se crearon antes de que
-- hubiera puerta de acceso.
UPDATE "companies" SET "betaAdmittedAt" = now();
