-- AlterTable
ALTER TABLE "users" ADD COLUMN     "noticePreferences" JSONB;

-- AlterTable
ALTER TABLE "work_orders" ADD COLUMN     "assignmentKey" TEXT;

-- AlterTable
ALTER TABLE "work_order_notices" ADD COLUMN     "assignmentKey" TEXT,
ADD COLUMN     "inBell" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "status" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "work_orders_assignmentKey_key" ON "work_orders"("assignmentKey");

-- CreateIndex
CREATE UNIQUE INDEX "work_order_notices_assignmentKey_key" ON "work_order_notices"("assignmentKey");

-- AddForeignKey
ALTER TABLE "work_order_notices" ADD CONSTRAINT "work_order_notices_assignmentKey_fkey" FOREIGN KEY ("assignmentKey") REFERENCES "work_orders"("assignmentKey") ON DELETE SET NULL ON UPDATE SET NULL;
