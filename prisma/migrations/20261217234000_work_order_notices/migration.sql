-- CreateTable
CREATE TABLE "work_order_notices" (
    "id" SERIAL NOT NULL,
    "companyId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "workOrderId" TEXT NOT NULL,
    "status" "WorkOrderStatus" NOT NULL,
    "actorName" TEXT NOT NULL,
    "unsigned" BOOLEAN NOT NULL DEFAULT false,
    "queuedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "work_order_notices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "work_order_notices_companyId_recipientId_id_idx" ON "work_order_notices"("companyId", "recipientId", "id");

-- CreateIndex
CREATE INDEX "work_order_notices_companyId_recipientId_readAt_idx" ON "work_order_notices"("companyId", "recipientId", "readAt");

-- CreateIndex
CREATE INDEX "work_order_notices_workOrderId_idx" ON "work_order_notices"("workOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "work_order_notices_recipientId_workOrderId_status_key" ON "work_order_notices"("recipientId", "workOrderId", "status");

-- AddForeignKey
ALTER TABLE "work_order_notices" ADD CONSTRAINT "work_order_notices_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_notices" ADD CONSTRAINT "work_order_notices_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_notices" ADD CONSTRAINT "work_order_notices_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "work_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
