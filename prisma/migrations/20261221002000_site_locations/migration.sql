-- CreateTable
CREATE TABLE "site_proposals" (
    "id" TEXT NOT NULL,
    "projectId" TEXT,
    "workOrderId" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "radiusMeters" INTEGER NOT NULL,

    CONSTRAINT "site_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_order_references" (
    "workOrderId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "radiusMeters" INTEGER NOT NULL,
    "validatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_order_references_pkey" PRIMARY KEY ("workOrderId")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_proposals_projectId_key" ON "site_proposals"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "site_proposals_workOrderId_key" ON "site_proposals"("workOrderId");

-- AddForeignKey
ALTER TABLE "site_proposals" ADD CONSTRAINT "site_proposals_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_proposals" ADD CONSTRAINT "site_proposals_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "work_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_references" ADD CONSTRAINT "work_order_references_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "work_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "site_proposals" ADD CONSTRAINT "proposal_one_target" CHECK (
  ("projectId" IS NULL) <> ("workOrderId" IS NULL)
);
ALTER TABLE "site_proposals" ADD CONSTRAINT "site_proposals_valid" CHECK (
  "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180
  AND "radiusMeters" BETWEEN 1 AND 10000
);
ALTER TABLE "work_order_references" ADD CONSTRAINT "work_order_references_valid" CHECK (
  "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180
  AND "radiusMeters" BETWEEN 1 AND 10000
);
