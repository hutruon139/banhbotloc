/*
  Warnings:

  - Added the required column `deliveryDate` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Order" ADD COLUMN "deliveryDate" TIMESTAMP(3);
UPDATE "Order" SET "deliveryDate" = "createdAt" WHERE "deliveryDate" IS NULL;
ALTER TABLE "Order" ALTER COLUMN "deliveryDate" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Order_deliveryDate_idx" ON "Order"("deliveryDate");
