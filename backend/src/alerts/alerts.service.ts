import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { AlertStatus, MachineStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAlerteDto } from './dto/create-alerte.dto';
import { RejectAlerteDto } from './dto/reject-alerte.dto';

@Injectable()
export class AlertsService {
  constructor(private prisma: PrismaService) {}

  // ── Créer une alerte ──────────────────────────────────
  async create(dto: CreateAlerteDto, createurId: number) {
    // Vérifier que la machine existe
    const machine = await this.prisma.machine.findUnique({
      where: { id: dto.machineId },
      include: { departement: true },
    });
    if (!machine) {
      throw new NotFoundException(`Machine #${dto.machineId} introuvable`);
    }

    // Récupérer le créateur pour avoir son shift et département
    const createur = await this.prisma.user.findUnique({
      where: { id: createurId },
      select: { shiftId: true, departementId: true, nom: true, prenom: true },
    });
    
    // Créer l'alerte
    const alerte = await this.prisma.alerte.create({
      data: { ...dto, createurId },
      include: {
        machine:  { select: { id: true, nom: true } },
        createur: { select: { id: true, nom: true, role: true } },
      },
    });

    // Machine → IN_MAINTENANCE automatiquement
    await this.prisma.machine.update({
      where: { id: dto.machineId },
      data: { etat: MachineStatus.IN_MAINTENANCE },
    });

    // Notifier un technicien disponible
    await this.notifyAvailableTech(alerte, createur);

    return alerte;
  }

  // ── Trouver et notifier un technicien disponible ──────
  private async notifyAvailableTech(alerte: any, createur: any) {
    // 1. Trouver tous les MAINTENANCE_TECH du même département et shift
    const techniciens = await this.prisma.user.findMany({
      where: {
        role: 'MAINTENANCE_TECH',
        departementId: createur.departementId,
        shiftId: createur.shiftId,
        expoPushToken: { not: null },
      },
    });

    if (techniciens.length === 0) {
      console.log('⚠️ Aucun technicien disponible avec un token push');
      return;
    }

    // 2. Trouver les techniciens occupés (ACCEPTED ou IN_PROGRESS)
    const techniciensBusy = await this.prisma.alerte.findMany({
      where: {
        statut: { in: [AlertStatus.ACCEPTED, AlertStatus.IN_PROGRESS] },
        accepteurId: { in: techniciens.map((t) => t.id) },
      },
      select: { accepteurId: true },
    });

    const busyIds = techniciensBusy
      .map((a) => a.accepteurId)
      .filter((id): id is number => id !== null);

    const techniciensLibres = techniciens.filter(
      (t) => !busyIds.includes(t.id),
    );

    if (techniciensLibres.length === 0) {
      // Tous occupés → notifier tous quand même
      console.log('⚠️ Tous les techniciens sont occupés — notification à tous');
      await this.sendPushNotification(
        techniciens.map((t) => t.expoPushToken!),
        alerte,
        true,
      );
      return;
    }

    // 3. Choisir UN technicien aléatoirement
    const randomIndex = Math.floor(Math.random() * techniciensLibres.length);
    const chosenTech  = techniciensLibres[randomIndex];

    console.log(`📱 Notification envoyée à ${chosenTech.nom} (ID: ${chosenTech.id})`);

    // 4. Envoyer la notification au technicien choisi
    await this.sendPushNotification([chosenTech.expoPushToken!], alerte, false);
  }

  // ── Envoyer notification Expo Push ────────────────────
  private async sendPushNotification(
    tokens: string[],
    alerte: any,
    allBusy: boolean,
  ) {
    const messages = tokens.map((token) => ({
      to: token,
      sound: 'default',
      title: `🚨 New Alert — ${alerte.machine.nom}`,
      body: allBusy
        ? `[All techs busy] ${alerte.description}`
        : alerte.description,
      data: { alerteId: alerte.id },
      priority: 'high',
    }));

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });
      const result = await response.json();
      console.log(`✅ Notification envoyée à ${tokens.length} technicien(s)`, result);
    } catch (error) {
      console.error('❌ Erreur notification push:', error);
    }
  }

  // ── Liste toutes les alertes ──────────────────────────
  async findAll(statut?: AlertStatus, currentUser?: { departementId: number; shiftId: number } | null) {
    return this.prisma.alerte.findMany({
      where: {
        ...(statut ? { statut } : {}),
        // Si MAINTENANCE_TECH → filtrer par département et shift
        ...(currentUser ? {
          machine: { departementId: currentUser.departementId },
          createur: { shiftId: currentUser.shiftId },
        } : {}),
      },
      include: {
        machine:      { select: { id: true, nom: true, etat: true } },
        createur:     { select: { id: true, nom: true, prenom: true, role: true } },
        accepteur:    { select: { id: true, nom: true, role: true } },
        validateur:   { select: { id: true, nom: true, role: true } },
        intervention: true,
      },
      orderBy: { horodatageCreation: 'desc' },
    });
  }

  // ── Une alerte par ID ─────────────────────────────────
  async findOne(id: number) {
    const alerte = await this.prisma.alerte.findUnique({
      where: { id },
      include: {
        machine:      { select: { id: true, nom: true, etat: true } },
        createur:     { select: { id: true, nom: true, role: true } },
        accepteur:    { select: { id: true, nom: true, role: true } },
        validateur:   { select: { id: true, nom: true, role: true } },
        intervention: true,
        escalades:    true,
      },
    });
    if (!alerte) {
      throw new NotFoundException(`Alerte #${id} introuvable`);
    }
    return alerte;
  }

  // ── Accepter une alerte (TechMaintenance) ─────────────
  async accept(id: number, accepteurId: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.NEW) {
      throw new BadRequestException(`L'alerte doit être en statut NEW`);
    }
    return this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.ACCEPTED,
        accepteurId,
        heureAcceptation: new Date(),
      },
    });
  }

  // ── Démarrer intervention (TechMaintenance) ───────────
  async start(id: number, technicienId: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.ACCEPTED) {
      throw new BadRequestException(`L'alerte doit être en statut ACCEPTED`);
    }

    await this.prisma.intervention.create({
      data: {
        alerteId:         id,
        technicienId,
        heureDebut:       new Date(),
        descriptionPanne: '',
        causeRacine:      '',
        solution:         '',
      },
    });

    return this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.IN_PROGRESS,
        heureDebutIntervention: new Date(),
      },
    });
  }
  

  // ── Renseigner détails intervention ───────────────────
  async updateDetails(id: number, details: any) {
  const alerte = await this.findOne(id);

  if (alerte.statut !== AlertStatus.IN_PROGRESS) {
    throw new BadRequestException(`L'alerte doit être IN_PROGRESS`);
  }

  // 🔥 1. récupérer intervention liée
  const intervention = await this.prisma.intervention.findFirst({
    where: { alerteId: id },
  });

  if (!intervention) {
    throw new Error('Intervention not found');
  }

  // 🔥 2. calcul durée en minutes (BACKEND 💪)
  const now = new Date();
  const dureeMinutes = Math.floor(
    (now.getTime() - new Date(intervention.heureDebut).getTime()) / 60000
  );

  // 🔥 3. update intervention
  const updatedIntervention = await this.prisma.intervention.update({
    where: { id: intervention.id },
    data: {
      descriptionPanne: details.descriptionPanne,
      causeRacine: details.causeRacine,
      solution: details.solution,
      piecesUtilisees: details.piecesUtilisees || '',
      heureFin: now,              // ✅ fin intervention
      dureeMinutes: dureeMinutes, // ✅ durée calculée
    },
  });

  return updatedIntervention;
}

  // ── Demander validation (TechMaintenance) ─────────────
  async requestValidation(id: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.IN_PROGRESS) {
      throw new BadRequestException(`L'alerte doit être IN_PROGRESS`);
    }
    return this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.AWAITING_VALIDATION,
        heureDemandeValidation: new Date(),
      },
    });
  }

  // ── TechQualite accepte la validation ─────────────────
  async acceptValidation(id: number, validateurId: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.AWAITING_VALIDATION) {
      throw new BadRequestException(`L'alerte doit être AWAITING_VALIDATION`);
    }
    return this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.BEING_VALIDATED,
        validateurId,
        heureAcceptationQualite: new Date(),
      },
    });
  }

  // ── TechQualite valide → CLOSED ────────────────────────
  async validate(id: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.BEING_VALIDATED) {
      throw new BadRequestException(`L'alerte doit être BEING_VALIDATED`);
    }

    await this.prisma.intervention.update({
      where: { alerteId: id },
      data: { heureFin: new Date() },
    });

    // Machine → RUNNING automatiquement
    await this.prisma.machine.update({
      where: { id: alerte.machineId },
      data: { etat: MachineStatus.RUNNING },
    });

    return this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.CLOSED,
        heureFermeture: new Date(),
      },
    });
  }

  // ── TechQualite refuse → retour IN_PROGRESS ───────────
  async reject(id: number, _dto: RejectAlerteDto) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.BEING_VALIDATED) {
      throw new BadRequestException(`L'alerte doit être BEING_VALIDATED`);
    }
    return this.prisma.alerte.update({
      where: { id },
      data: { statut: AlertStatus.IN_PROGRESS },
    });
  }

  // ── Supprimer une alerte ──────────────────────────────
  async remove(id: number) {
    await this.findOne(id);

    await this.prisma.intervention.deleteMany({ where: { alerteId: id } });
    await this.prisma.escalade.deleteMany({ where: { alerteId: id } });
    await this.prisma.alerte.delete({ where: { id } });

    return { message: `Alerte #${id} supprimée avec succès` };
  }

  // ── Historique des alertes ────────────────────────────
  async findHistory(filters: {
    machineId?: number;
    statut?: AlertStatus;
    dateDebut?: string;
    dateFin?: string;
  }) {
    return this.prisma.alerte.findMany({
      where: {
        ...(filters.machineId && { machineId: filters.machineId }),
        ...(filters.statut    && { statut: filters.statut }),
        ...(filters.dateDebut && filters.dateFin && {
          horodatageCreation: {
            gte: new Date(filters.dateDebut),
            lte: new Date(filters.dateFin),
          },
        }),
      },
      include: {
        machine:      { select: { nom: true } },
        createur:     { select: { nom: true, role: true } },
        intervention: true,
      },
      orderBy: { horodatageCreation: 'desc' },
    });
  }

  // ── Statistiques des alertes ──────────────────────────
  async getStats() {
    const [totalPending, inProgress] = await Promise.all([
      this.prisma.alerte.count({ where: { statut: AlertStatus.NEW } }),
      this.prisma.alerte.count({ where: { statut: AlertStatus.IN_PROGRESS } }),
    ]);

    return { totalPending, inProgress };
  }
}