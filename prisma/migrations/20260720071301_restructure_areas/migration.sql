/*
  Warnings:

  - You are about to drop the column `description` on the `DeliveryArea` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `DeliveryArea` table. All the data in the column will be lost.
  - Added the required column `areaId` to the `DeliveryArea` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "DeliveryArea" DROP COLUMN "description",
DROP COLUMN "name",
ADD COLUMN     "areaId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "locationAreaId" TEXT;

-- CreateTable
CREATE TABLE "Area" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Area_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LocationArea" (
    "id" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LocationArea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LocationArea_areaId_idx" ON "LocationArea"("areaId");

-- CreateIndex
CREATE INDEX "DeliveryArea_areaId_idx" ON "DeliveryArea"("areaId");

-- CreateIndex
CREATE INDEX "Reservation_locationAreaId_idx" ON "Reservation"("locationAreaId");

-- AddForeignKey
ALTER TABLE "DeliveryArea" ADD CONSTRAINT "DeliveryArea_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LocationArea" ADD CONSTRAINT "LocationArea_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_locationAreaId_fkey" FOREIGN KEY ("locationAreaId") REFERENCES "LocationArea"("id") ON DELETE SET NULL ON UPDATE CASCADE;
