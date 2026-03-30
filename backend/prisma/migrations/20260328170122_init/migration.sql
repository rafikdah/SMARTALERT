-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OPERATOR', 'MAINTENANCE_TECH', 'QUALITY_TECH', 'TEAM_LEADER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER', 'PRODUCTION_MANAGER', 'PLANT_MANAGER');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('NEW', 'ACCEPTED', 'IN_PROGRESS', 'AWAITING_VALIDATION', 'BEING_VALIDATED', 'CLOSED', 'REJECTED');

-- CreateEnum
CREATE TYPE "NiveauEscalade" AS ENUM ('NORMAL', 'TEAM_LEADER_ALERTE', 'MAINTENANCE_MGR_ALERTE', 'LATE', 'CRITICAL');

-- CreateEnum
CREATE TYPE "MachineStatus" AS ENUM ('RUNNING', 'STOPPED', 'IN_MAINTENANCE');

-- CreateTable
CREATE TABLE "Departement" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Departement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shift" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "heureDebut" TIMESTAMP(3) NOT NULL,
    "heureFin" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "matricule" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "refreshTokenHash" TEXT,
    "role" "Role" NOT NULL,
    "present" BOOLEAN,
    "departementId" INTEGER NOT NULL,
    "shiftId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Machine" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "etat" "MachineStatus" NOT NULL DEFAULT 'RUNNING',
    "tempsArretCumule" INTEGER NOT NULL DEFAULT 0,
    "departementId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Machine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alerte" (
    "id" SERIAL NOT NULL,
    "description" TEXT NOT NULL,
    "photoUrl" TEXT,
    "horodatageCreation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "heureAcceptation" TIMESTAMP(3),
    "heureDebutIntervention" TIMESTAMP(3),
    "heureDemandeValidation" TIMESTAMP(3),
    "heureAcceptationQualite" TIMESTAMP(3),
    "heureFermeture" TIMESTAMP(3),
    "statut" "AlertStatus" NOT NULL DEFAULT 'NEW',
    "niveauEscalade" "NiveauEscalade" NOT NULL DEFAULT 'NORMAL',
    "machineId" INTEGER NOT NULL,
    "createurId" INTEGER NOT NULL,
    "accepteurId" INTEGER,
    "validateurId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alerte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Intervention" (
    "id" SERIAL NOT NULL,
    "descriptionPanne" TEXT NOT NULL,
    "causeRacine" TEXT NOT NULL,
    "solution" TEXT NOT NULL,
    "piecesUtilisees" TEXT,
    "heureDebut" TIMESTAMP(3) NOT NULL,
    "heureFin" TIMESTAMP(3),
    "dureeMinutes" INTEGER,
    "alerteId" INTEGER NOT NULL,
    "technicienId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Intervention_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Escalade" (
    "id" SERIAL NOT NULL,
    "alerteId" INTEGER NOT NULL,
    "niveau" "NiveauEscalade" NOT NULL,
    "notifieA" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Escalade_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Departement_nom_key" ON "Departement"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_matricule_key" ON "User"("matricule");

-- CreateIndex
CREATE INDEX "Alerte_statut_idx" ON "Alerte"("statut");

-- CreateIndex
CREATE INDEX "Alerte_machineId_idx" ON "Alerte"("machineId");

-- CreateIndex
CREATE INDEX "Alerte_horodatageCreation_idx" ON "Alerte"("horodatageCreation");

-- CreateIndex
CREATE UNIQUE INDEX "Intervention_alerteId_key" ON "Intervention"("alerteId");

-- CreateIndex
CREATE UNIQUE INDEX "Escalade_alerteId_niveau_key" ON "Escalade"("alerteId", "niveau");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departementId_fkey" FOREIGN KEY ("departementId") REFERENCES "Departement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Machine" ADD CONSTRAINT "Machine_departementId_fkey" FOREIGN KEY ("departementId") REFERENCES "Departement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "Machine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_createurId_fkey" FOREIGN KEY ("createurId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_accepteurId_fkey" FOREIGN KEY ("accepteurId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_validateurId_fkey" FOREIGN KEY ("validateurId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Intervention" ADD CONSTRAINT "Intervention_alerteId_fkey" FOREIGN KEY ("alerteId") REFERENCES "Alerte"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Intervention" ADD CONSTRAINT "Intervention_technicienId_fkey" FOREIGN KEY ("technicienId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Escalade" ADD CONSTRAINT "Escalade_alerteId_fkey" FOREIGN KEY ("alerteId") REFERENCES "Alerte"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
