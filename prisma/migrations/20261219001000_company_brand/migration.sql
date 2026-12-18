CREATE TABLE "company_brands" (
    "companyId" TEXT NOT NULL,
    "primary" VARCHAR(7) NOT NULL,
    "secondary" VARCHAR(7) NOT NULL,
    "logo" BYTEA,
    CONSTRAINT "company_brands_pkey" PRIMARY KEY ("companyId"),
    CONSTRAINT "company_brands_colors" CHECK ("primary" ~ '^#[0-9A-Fa-f]{6}$' AND "secondary" ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT "company_brands_logo_size" CHECK (octet_length("logo") BETWEEN 1 AND 327680)
);

ALTER TABLE "company_brands" ADD CONSTRAINT "company_brands_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
