CREATE TABLE "commercial_defaults" (
    "companyId" TEXT NOT NULL,
    "validityDays" INTEGER,
    "payment" VARCHAR(600),
    "warranty" VARCHAR(600),
    "thanks" VARCHAR(160),
    "footer" VARCHAR(120),
    CONSTRAINT "commercial_defaults_pkey" PRIMARY KEY ("companyId"),
    CONSTRAINT "commercial_defaults_days" CHECK ("validityDays" BETWEEN 1 AND 365),
    CONSTRAINT "commercial_defaults_companyId_fkey" FOREIGN KEY ("companyId")
        REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "quotes" ADD COLUMN "thanks" VARCHAR(160), ADD COLUMN "footer" VARCHAR(120);
ALTER TABLE "work_orders" ADD COLUMN "thanks" VARCHAR(160), ADD COLUMN "footer" VARCHAR(120);
