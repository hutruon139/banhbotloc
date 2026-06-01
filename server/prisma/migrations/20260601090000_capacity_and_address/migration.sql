-- CreateEnum
CREATE TYPE "AddressType" AS ENUM ('MITEK', 'VINHOMES');

-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('BANH', 'CHA', 'NUOC');

-- AlterTable Product: add nullable cols, backfill, then enforce
ALTER TABLE "Product" ADD COLUMN "category" "ProductCategory";
ALTER TABLE "Product" ADD COLUMN "banhUnits" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN "chaUnits" INTEGER NOT NULL DEFAULT 0;

UPDATE "Product" SET category='BANH', "banhUnits"=1, "chaUnits"=0 WHERE name='Bánh chay';
UPDATE "Product" SET category='BANH', "banhUnits"=1, "chaUnits"=0 WHERE name='Bánh bột lọc tôm thịt';
UPDATE "Product" SET category='BANH', "banhUnits"=1, "chaUnits"=0 WHERE name='Bánh lọc tôm';
UPDATE "Product" SET category='BANH', "banhUnits"=11, "chaUnits"=0 WHERE name='Combo 11 bánh lọc tôm thịt';
UPDATE "Product" SET category='BANH', "banhUnits"=11, "chaUnits"=0 WHERE name='Combo 11 Bánh lọc tôm';
UPDATE "Product" SET category='BANH', "banhUnits"=10, "chaUnits"=1 WHERE name='Combo 10 bánh tôm thịt + 1 chả';
UPDATE "Product" SET category='BANH', "banhUnits"=10, "chaUnits"=1 WHERE name='Combo 10 bánh tôm + 1 chả';
UPDATE "Product" SET category='CHA', "banhUnits"=0, "chaUnits"=1 WHERE name='Chả Huế';
UPDATE "Product" SET category='CHA', "banhUnits"=0, "chaUnits"=2 WHERE name='Combo 2 chả Huế';
UPDATE "Product" SET category='NUOC', "banhUnits"=0, "chaUnits"=0 WHERE name='Nước Sâm';

-- Any unmapped rows default
UPDATE "Product" SET category='BANH' WHERE category IS NULL;

ALTER TABLE "Product" ALTER COLUMN "category" SET NOT NULL;

-- AlterTable Order: add address fields, backfill, drop old
ALTER TABLE "Order" ADD COLUMN "addressType" "AddressType";
ALTER TABLE "Order" ADD COLUMN "building" TEXT;

UPDATE "Order" SET "addressType"='MITEK' WHERE "addressType" IS NULL;

ALTER TABLE "Order" ALTER COLUMN "addressType" SET NOT NULL;
ALTER TABLE "Order" DROP COLUMN "address";

-- CreateIndex
CREATE INDEX "Order_phone_idx" ON "Order"("phone");
