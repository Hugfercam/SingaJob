-- CreateEnum
CREATE TYPE "ExpenseKind" AS ENUM ('MATERIAL', 'SUBCONTRACT', 'OTHER');

-- CreateTable
CREATE TABLE "labor_rates" (
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "validFrom" DATE NOT NULL,
    "cents" INTEGER NOT NULL,

    CONSTRAINT "labor_rates_pkey" PRIMARY KEY ("companyId","userId","validFrom")
);

-- CreateTable
CREATE TABLE "project_cost_plans" (
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "labor" INTEGER NOT NULL,
    "materials" INTEGER NOT NULL,
    "subcontract" INTEGER NOT NULL,
    "other" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "project_cost_plans_pkey" PRIMARY KEY ("companyId","projectId")
);

-- CreateTable
CREATE TABLE "project_expenses" (
    "id" UUID NOT NULL,
    "companyId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kind" "ExpenseKind" NOT NULL,
    "description" VARCHAR(160) NOT NULL,
    "cents" INTEGER NOT NULL,
    "spentOn" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,

    CONSTRAINT "project_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_expenses_companyId_projectId_spentOn_idx" ON "project_expenses"("companyId", "projectId", "spentOn");

-- CreateIndex
CREATE UNIQUE INDEX "users_companyId_id_key" ON "users"("companyId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "projects_companyId_id_key" ON "projects"("companyId", "id");

-- AddForeignKey
ALTER TABLE "labor_rates" ADD CONSTRAINT "labor_rates_companyId_userId_fkey" FOREIGN KEY ("companyId", "userId") REFERENCES "users"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_cost_plans" ADD CONSTRAINT "project_cost_plans_companyId_projectId_fkey" FOREIGN KEY ("companyId", "projectId") REFERENCES "projects"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_companyId_projectId_fkey" FOREIGN KEY ("companyId", "projectId") REFERENCES "projects"("companyId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "labor_rates" ADD CONSTRAINT "labor_rates_positive" CHECK ("cents" > 0);
ALTER TABLE "project_cost_plans" ADD CONSTRAINT "project_cost_plans_nonnegative"
  CHECK ("labor" >= 0 AND "materials" >= 0 AND "subcontract" >= 0 AND "other" >= 0);
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_valid"
  CHECK ("cents" > 0 AND ("voidedAt" IS NULL) = ("voidedBy" IS NULL));
