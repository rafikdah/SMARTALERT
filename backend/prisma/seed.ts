import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
      // --- Début insertion automatique des alertes/interventions pour machines Fakra ---
      // Remplace ce tableau par le tableau filtré (chaque objet = une ligne du tableau)
      type AlerteSeed = {
        machine: string;
        description: string;
        cause: string;
        solution: string;
        departementId: number;
        dureeMinutes?: number;
        date?: string;
      };
      const SHIFT_IDS = [73, 74]; // POSTE 1 → 73, POSTE 2 → 74
      function randomShiftId() { return SHIFT_IDS[Math.floor(Math.random() * SHIFT_IDS.length)]; }
      function randomHeureDebut(dateStr?: string): Date {
        const base = dateStr ? new Date(dateStr) : new Date();
        base.setHours(Math.floor(Math.random() * 20), Math.floor(Math.random() * 60), 0, 0);
        return base;
      }
      const alertes: AlerteSeed[] = [
        // ── 23/02/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-013', description: "problème sertissage inner et outer et problème assemblage",
          cause: "problème sertissage inner et outer", solution: "reglage de position de sertissage inner et reglage de l'outil outer",
          departementId: 76, dureeMinutes: 90, date: '2026-02-23'
        },
        // ── 24/02/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-03', description: "validation de qualité",
          cause: "validation de qualité", solution: "verification l'hauteur et centrage bloc sertissage et reglage parametre de denudage",
          departementId: 76, dureeMinutes: 25, date: '2026-02-24'
        },
        {
          machine: 'ACU-07', description: "Problème foil check et problm sertissage de sleeve",
          cause: "Problème foil check et sertissage sleeve", solution: "verification l'hauteur et centrage bloc sertissage et reglage parametre de denudage",
          departementId: 76, dureeMinutes: 60, date: '2026-02-24'
        },
        {
          machine: 'ACU-013', description: "problème sertissage inner,sleeve et outer et problème assemblage",
          cause: "problème sertissage inner,sleeve et outer", solution: "reglage de position de sertissage inner,sleeve et reglage de l'outil outer",
          departementId: 76, dureeMinutes: 70, date: '2026-02-24'
        },
        {
          machine: 'ACU-010', description: "problème assemblage de inner vers outer",
          cause: "problème assemblage de inner vers outer", solution: "changement de ressort et reglage de position de sertissage inner",
          departementId: 76, dureeMinutes: 30, date: '2026-02-24'
        },
        {
          machine: 'ACU-08', description: "problème assemblage de inner vers outer",
          cause: "problème assemblage de inner vers outer", solution: "changement de ressort",
          departementId: 76, dureeMinutes: 20, date: '2026-02-24'
        },
        {
          machine: 'ACU-03', description: "validation de qualité",
          cause: "validation de qualité", solution: "ajustement de hauteur de sertissage inner et sleeve et reglage hauteur sertissage de foilant outer",
          departementId: 76, dureeMinutes: 25, date: '2026-02-24'
        },
        {
          machine: 'ACU-08', description: "changement d'article",
          cause: "changement d'article", solution: "changement d'article les attenel RG58 vers Mal RG58",
          departementId: 76, dureeMinutes: 30, date: '2026-02-24'
        },
        {
          machine: 'ACU-03', description: "validation de qualité",
          cause: "validation de qualité", solution: "reglage presence de bavure",
          departementId: 76, dureeMinutes: 20, date: '2026-02-24'
        },
        {
          machine: 'ACU-010', description: "Problème assemblage et sertissage inner",
          cause: "Problème assemblage et sertissage inner", solution: "centrage outil sertissage et reglage les tige de centrage et suivie la machine",
          departementId: 76, dureeMinutes: 40, date: '2026-02-24'
        },
        // ── 25/02/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-03', description: "validation de qualité",
          cause: "validation de qualité", solution: "reglage problème présense de bavure et sertissage sleeve et validation de qualité",
          departementId: 76, dureeMinutes: 30, date: '2026-02-25'
        },
        {
          machine: 'ACU-013', description: "validation de qualité",
          cause: "validation de qualité", solution: "reglage problème présense de bavure et sertissage sleeve et validation de qualité",
          departementId: 76, dureeMinutes: 35, date: '2026-02-25'
        },
        {
          machine: 'ACU-08', description: "Problème Sertissage inner",
          cause: "Problème Sertissage inner", solution: "reglage POSITION chariot et lingeur inner",
          departementId: 76, dureeMinutes: 40, date: '2026-02-25'
        },
        {
          machine: 'ACU-013', description: "problème de inner vers outer",
          cause: "problème de inner vers outer", solution: "reglage de pince de transfert et assemblage et leur positionnement",
          departementId: 76, dureeMinutes: 75, date: '2026-02-25'
        },
        // ── 26/02/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-07', description: "validation de qualité",
          cause: "validation de qualité", solution: "reglage problème présense de bavure et sertissage sleeve et validation de qualité",
          departementId: 76, dureeMinutes: 30, date: '2026-02-26'
        },
        {
          machine: 'ACU-013', description: "reglage problème présense de bavure et position sertissage inner",
          cause: "bavure et position sertissage inner", solution: "reglage problème présense de bavure et position sertissage inner et validation de qualité",
          departementId: 76, dureeMinutes: 60, date: '2026-02-26'
        },
        {
          machine: 'ACU-09', description: "validation de qualité ET problème crimp inner",
          cause: "validation de qualité ET problème crimp inner", solution: "reglage problème présense de bavure et validation de qualité",
          departementId: 76, dureeMinutes: 60, date: '2026-02-26'
        },
        {
          machine: 'ACU-08', description: "problème de profondeur de inner par rapport outer",
          cause: "problème de profondeur de inner par rapport outer", solution: "reglage de position de pince d'assemblage et de l'outil outer",
          departementId: 76, dureeMinutes: 50, date: '2026-02-26'
        },
        {
          machine: 'ACU-013', description: "validation de qualité",
          cause: "validation de qualité", solution: "reglage cage de sertissage",
          departementId: 76, dureeMinutes: 15, date: '2026-02-26'
        },
        {
          machine: 'C-COAX-10', description: "problème de détection",
          cause: "problème de détection", solution: "reglage de pé de verrouillage de maintien",
          departementId: 76, dureeMinutes: 20, date: '2026-02-26'
        },
        // ── 27/02/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-03', description: "validation de qualité ET problème crimp inner",
          cause: "validation de qualité ET problème crimp inner", solution: "reglage problème présense de bavure et validation de qualité et sertissage ET validation de qualité",
          departementId: 76, dureeMinutes: 60, date: '2026-02-27'
        },
        {
          machine: 'ACU-010', description: "problème assemblage de inner vers outer",
          cause: "problème assemblage de inner vers outer", solution: "centrage outil sertissage outer reglage de position de sertissage inner",
          departementId: 76, dureeMinutes: 25, date: '2026-02-27'
        },
        {
          machine: 'C-COAX-10', description: "problème de counter partie",
          cause: "problème de counter partie", solution: "reglage de counter partie",
          departementId: 76, dureeMinutes: 120, date: '2026-02-27'
        },
        {
          machine: 'ACU-010', description: "Validation microsection",
          cause: "Validation microsection", solution: "reglage de position sertissage inner",
          departementId: 76, dureeMinutes: 20, date: '2026-02-27'
        },
        {
          machine: 'ACU-011', description: "Problème sertissage inner",
          cause: "Problème sertissage inner", solution: "reglage de position sertissage inner",
          departementId: 76, dureeMinutes: 20, date: '2026-02-27'
        },
        {
          machine: 'ACU-011', description: "Validation microsection",
          cause: "Validation microsection", solution: "reglage de position sertissage inner",
          departementId: 76, dureeMinutes: 25, date: '2026-02-27'
        },
        {
          machine: 'ACU-07', description: "ressort pince de transfert endomage",
          cause: "ressort pince de transfert endomage", solution: "changement de ressort",
          departementId: 76, dureeMinutes: 20, date: '2026-02-27'
        },
        {
          machine: 'ACU-013', description: "changement d'article",
          cause: "changement d'article", solution: "changement d'article",
          departementId: 76, dureeMinutes: 30, date: '2026-02-27'
        },
        {
          machine: 'ACU-06', description: "ASSMBLAGE",
          cause: "ASSMBLAGE", solution: "changement RESSORT messer outer",
          departementId: 76, dureeMinutes: 30, date: '2026-02-27'
        },
        // ── 28/02/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-03', description: "assemblage et foil",
          cause: "assemblage et foil", solution: "reglage outil outer et lame de denudage",
          departementId: 76, dureeMinutes: 35, date: '2026-02-28'
        },
        {
          machine: 'C-COAX-10', description: "problème POINT marouage",
          cause: "problème POINT marouage", solution: "redemarrage machine changement pc",
          departementId: 76, dureeMinutes: 60, date: '2026-02-28'
        },
        {
          machine: 'ACU-08', description: "changement d'article male rg58 ET PROBLEM crimp inner",
          cause: "changement d'article male rg58 ET PROBLEM crimp inner", solution: "changement de l'outil et gauge centrage et reglage positionnement reglage parametre denudage et reglage positionnement de chemise de coax 14",
          departementId: 76, dureeMinutes: 120, date: '2026-02-28'
        },
        {
          machine: 'ACU-08', description: "problème denudage de centre conducteur",
          cause: "problème denudage de centre conducteur", solution: "reglage de pince de transfert et de denudage de centre conducteur",
          departementId: 76, dureeMinutes: 45, date: '2026-02-28'
        },
        {
          machine: 'ACU-07', description: "Problème Sertissage inner",
          cause: "Problème Sertissage inner", solution: "reglage POSITION chariot et lingeur inner",
          departementId: 76, dureeMinutes: 20, date: '2026-02-28'
        },
        {
          machine: 'ACU-03', description: "Bouchage de circuit pnématique",
          cause: "Bouchage de circuit pnématique", solution: "demontage le tuo de souffleur et nettoyer",
          departementId: 76, dureeMinutes: 20, date: '2026-02-28'
        },
        {
          machine: 'ACU-011', description: "Problème premier contacte",
          cause: "Problème premier contacte", solution: "reglage insertion de cable et X et Y et mettre le geauge de test a zero",
          departementId: 76, dureeMinutes: 30, date: '2026-02-28'
        },
        // ── 02/03/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-08', description: "Problème détection de capteur B32 ET short circuit",
          cause: "Problème détection de capteur B32 ET short circuit", solution: "verification le capteur et fait des reglage, reglage parametre denudage et tweaking",
          departementId: 76, dureeMinutes: 120, date: '2026-03-02'
        },
        {
          machine: 'ACU-013', description: "problème de inner vers outer",
          cause: "problème de inner vers outer", solution: "reglage de pince de transfert et assemblage et leur positionnement",
          departementId: 76, dureeMinutes: 60, date: '2026-03-02'
        },
        {
          machine: 'C-COAX-10', description: "problème de inner vers outer",
          cause: "problème de inner vers outer", solution: "redemarrage machine changement pc",
          departementId: 76, dureeMinutes: 60, date: '2026-03-02'
        },
        {
          machine: 'ACU-013', description: "problème de inner vers outer",
          cause: "problème de inner vers outer", solution: "reglage de pince de transfert et assemblage et leur positionnement",
          departementId: 76, dureeMinutes: 20, date: '2026-03-02'
        },
        {
          machine: 'ACU-08', description: "FOIL check",
          cause: "FOIL check", solution: "reglage de paramètres de denudage",
          departementId: 76, dureeMinutes: 20, date: '2026-03-02'
        },
        // ── 03/03/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-013', description: "Problème d'assemblage inner vers outer",
          cause: "Problème d'assemblage inner vers outer", solution: "centrage le contacte inner au niveau de sertissage et reglage les tige de centrage",
          departementId: 76, dureeMinutes: 40, date: '2026-03-03'
        },
        {
          machine: 'ACU-07', description: "Problème Sertissage OUTER",
          cause: "Problème Sertissage OUTER", solution: "changement ressort outer",
          departementId: 76, dureeMinutes: 20, date: '2026-03-03'
        },
        {
          machine: 'ACU-06', description: "Problème Sertissage OUTER",
          cause: "Problème Sertissage OUTER", solution: "changement ressort outer reglage positionnement chariot",
          departementId: 76, dureeMinutes: 25, date: '2026-03-03'
        },
        {
          machine: 'ACU-08', description: "changement d'article",
          cause: "changement d'article", solution: "changement d'outil et gauge",
          departementId: 76, dureeMinutes: 60, date: '2026-03-03'
        },
        {
          machine: 'ACU-013', description: "Problème d'assemblage inner vers outer, crimp inner et short circuit",
          cause: "crimp inner et short circuit", solution: "centrage le contacte inner au niveau de sertissage et reglage les tige de centrage, changement ressort pince transfert et reglage parametre inner",
          departementId: 76, dureeMinutes: 30, date: '2026-03-03'
        },
        // ── 04/03/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-08', description: "changement d'article",
          cause: "changement d'article", solution: "changement d'outil et gauge",
          departementId: 76, dureeMinutes: 60, date: '2026-03-04'
        },
        // ── 05/03/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-012', description: "Problème CRIMP inner, sleeve et foil",
          cause: "Problème CRIMP inner, sleeve et foil", solution: "reglage parametre denudage, jacket tweaking",
          departementId: 76, dureeMinutes: 31, date: '2026-03-05'
        },
        {
          machine: 'ACU-08', description: "Problème SHORT circuit et foil",
          cause: "Problème SHORT circuit et foil", solution: "reglage parametre denudage, tweaking",
          departementId: 76, dureeMinutes: 90, date: '2026-03-05'
        },
        {
          machine: 'ACU-011', description: "OUTER endomage",
          cause: "OUTER endomage", solution: "reglage de position de sertissage outil",
          departementId: 76, dureeMinutes: 45, date: '2026-03-05'
        },
        {
          machine: 'C-COAX-10', description: "problème de module de test et reglage de verrin de verrouillage",
          cause: "problème de module de test", solution: "changement de module de test et reglage de verrin de verrouillage",
          departementId: 76, dureeMinutes: 50, date: '2026-03-05'
        },
        // ── 06/03/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'ACU-013', description: "Problème d'assemblage inner vers outer",
          cause: "Problème d'assemblage inner vers outer", solution: "centrage le contacte inner au niveau de sertissage et reglage les tige de centrage IT reglage apticulaire splicycle",
          departementId: 76, dureeMinutes: 30, date: '2026-03-06'
        },
        {
          machine: 'ACU-012', description: "changement d'article",
          cause: "changement d'article", solution: "changement d'outil et gauge",
          departementId: 76, dureeMinutes: 40, date: '2026-03-06'
        },
        {
          machine: 'ACU-06', description: "validation de qualité pour microsection",
          cause: "validation de qualité pour microsection", solution: "ajustement de lame sertissage inner",
          departementId: 76, dureeMinutes: 40, date: '2026-03-06'
        },
        // ── 07/03/2026 ──────────────────────────────────────────────────────────
        {
          machine: 'C-COAX-10', description: "problème de détection et de continuité et changement d'article",
          cause: "problème de détection et de continuité", solution: "reglage de module de teste et reglage du verrin de verrouillage changement d'article",
          departementId: 76, dureeMinutes: 79, date: '2026-03-07'
        },
      ];

      // Récupérer tous les opérateurs Fakra
      const operateursFakra = await prisma.user.findMany({
        where: { role: 'OPERATOR', departementId: 76 },
      });
      // Récupérer tous les techniciens maintenance Fakra
      const techMaintFakra = await prisma.user.findMany({
        where: { role: 'MAINTENANCE_TECH', departementId: 76 },
      });
      // Récupérer tous les techniciens qualité Fakra
      const techQualFakra = await prisma.user.findMany({
        where: { role: 'QUALITY_TECH', departementId: 76 },
      });
      // Récupérer toutes les machines Fakra
      const machinesFakra = await prisma.machine.findMany({
        where: { departementId: 76 },
      });

      function randomUser(users: any[]) {
        if (users.length === 0) throw new Error('Aucun utilisateur trouvé');
        return users[Math.floor(Math.random() * users.length)];
      }

      function addMinutes(date: Date, minutes: number): Date {
        return new Date(date.getTime() + minutes * 60000);
      }

      for (const alerte of alertes) {
        const machine = machinesFakra.find(m => m.nom === alerte.machine);
        if (!machine) {
          console.warn(`⚠️  Machine non trouvée: "${alerte.machine}" | Machines dispo: ${machinesFakra.map(m => m.nom).join(', ')}`);
          continue;
        }

        const shiftId = randomShiftId();
        const createur = randomUser(operateursFakra);
        const accepteur = randomUser(techMaintFakra);
        const validateur = randomUser(techQualFakra);

        // Timeline :
        // horodatageCreation → +[2-10 min] → heureAcceptation
        // heureAcceptation   → +[1-5 min]  → heureDebutIntervention
        // heureDebutIntervention + dureeMinutes → heureDemandeValidation
        // heureDemandeValidation → +[2-10 min] → heureAcceptationQualite
        // heureAcceptationQualite → +[2-8 min] → heureFermeture
        const horodatageCreation = randomHeureDebut(alerte.date);
        const heureAcceptation = addMinutes(horodatageCreation, 3);
        const heureDebutIntervention = addMinutes(heureAcceptation, 1 + Math.floor(Math.random() * 4));
        const heureDemandeValidation = addMinutes(heureDebutIntervention, alerte.dureeMinutes ?? 30);
        const heureAcceptationQualite = addMinutes(heureDemandeValidation, 2 + Math.floor(Math.random() * 8));
        const heureFermeture = addMinutes(heureAcceptationQualite, 2 + Math.floor(Math.random() * 6));

        // Créer l'alerte avec cycle complet
        const createdAlerte = await prisma.alerte.create({
          data: {
            description: alerte.description,
            createurId: createur.id,
            accepteurId: accepteur.id,
            validateurId: validateur.id,
            machineId: machine.id,
            shiftId,
            departementId: alerte.departementId,
            statut: 'CLOSED',
            horodatageCreation,
            heureAcceptation,
            heureDebutIntervention,
            heureDemandeValidation,
            heureAcceptationQualite,
            heureFermeture,
          },
        });

        // Créer l'intervention liée
        const heureFin = heureDemandeValidation;
        await prisma.intervention.create({
          data: {
            alerteId: createdAlerte.id,
            descriptionPanne: alerte.description,
            causeRacine: alerte.cause,
            solution: alerte.solution,
            heureDebut: heureDebutIntervention,
            heureFin,
            dureeMinutes: alerte.dureeMinutes ?? null,
            technicienId: accepteur.id,
          },
        });

        console.log(`✅ Alerte créée: ${alerte.machine} - ${alerte.description}`);
      }
      // --- Fin insertion automatique des alertes/interventions ---

  console.log('✅ Seed terminé !');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());