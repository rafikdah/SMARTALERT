/*
  Warnings:

  - Added the required column `departementId` to the `Alerte` table without a default value. This is not possible if the table is not empty.
  - Added the required column `shiftId` to the `Alerte` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Alerte" ADD COLUMN     "departementId" INTEGER NOT NULL,
ADD COLUMN     "shiftId" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "Alerte_departementId_idx" ON "Alerte"("departementId");

-- CreateIndex
CREATE INDEX "Alerte_shiftId_idx" ON "Alerte"("shiftId");

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_departementId_fkey" FOREIGN KEY ("departementId") REFERENCES "Departement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
