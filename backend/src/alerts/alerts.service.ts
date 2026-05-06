import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { AlertStatus, MachineStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateAlerteDto } from './dto/create-alerte.dto';
import { RejectAlerteDto } from './dto/reject-alerte.dto';

@Injectable()
export class AlertsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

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

  // Récupérer le créateur
  const createur = await this.prisma.user.findUnique({
    where: { id: createurId },
    select: {
      shiftId: true,
      departementId: true,
      nom: true,
      prenom: true,
    },
  });

  if (!createur) {
    throw new NotFoundException(`User #${createurId} introuvable`);
  }

  // 🔥 CRÉATION ALERTE CORRIGÉE
  const alerte = await this.prisma.alerte.create({
    data: {
      ...dto,
      createurId,

      // ✅ IMPORTANT : snapshot du user
      shiftId: createur.shiftId,
      departementId: createur.departementId,
    },
    include: {
      machine: { select: { id: true, nom: true } },
      createur: { select: { id: true, nom: true, role: true } },
      departement: true,
      shift: true,
    },
  });

  // Machine → IN_MAINTENANCE automatiquement
  await this.prisma.machine.update({
    where: { id: dto.machineId },
    data: { etat: MachineStatus.IN_MAINTENANCE },
  });

  // Notifier un technicien disponible
  await this.notifyAvailableTech(alerte);

  return alerte;
}

  // ── Trouver et notifier un technicien disponible ──────
  private async notifyAvailableTech(alerte: any) {
    // 1. Trouver tous les MAINTENANCE_TECH du même département et shift
    const techniciens = await this.prisma.user.findMany({
      where: {
        role: 'MAINTENANCE_TECH',
        departementId: alerte.departementId,
        shiftId: alerte.shiftId,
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
      await this.notifications.send(
        techniciens.map((t) => t.expoPushToken!),
        `🚨 New Alert — ${alerte.machine.nom}`,
        `[All techs busy] ${alerte.description}`,
        { alerteId: alerte.id, type: 'NEW_ALERT' },
      );
      return;
    }

    // 3. Choisir UN technicien aléatoirement
    const randomIndex = Math.floor(Math.random() * techniciensLibres.length);
    const chosenTech  = techniciensLibres[randomIndex];

    console.log(`📱 Notification envoyée à ${chosenTech.nom} (ID: ${chosenTech.id})`);

    // 4. Envoyer la notification au technicien choisi
    await this.notifications.send(
      [chosenTech.expoPushToken!],
      `🚨 New Alert — ${alerte.machine.nom}`,
      alerte.description,
      { alerteId: alerte.id, type: 'NEW_ALERT' },
    );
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
        machine:      { select: { id: true, nom: true, etat: true, departement: { select: { id: true, nom: true } } } },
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
        createur:     { select: { id: true, nom: true, role: true, expoPushToken: true } },
        accepteur:    { select: { id: true, nom: true, role: true, expoPushToken: true } },
        validateur:   { select: { id: true, nom: true, role: true, expoPushToken: true } },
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
    const updated = await this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.ACCEPTED,
        accepteurId,
        heureAcceptation: new Date(),
      },
    });

    if (alerte.createur?.expoPushToken) {
      await this.notifications.send(
        alerte.createur.expoPushToken,
        '✅ Alert Accepted',
        `Your alert for ${alerte.machine.nom} has been accepted by a technician`,
        { alerteId: id, type: 'ALERT_ACCEPTED' },
      );
    }

    return updated;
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

    const updated = await this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.IN_PROGRESS,
        heureDebutIntervention: new Date(),
      },
    });

    if (alerte.createur?.expoPushToken) {
      await this.notifications.send(
        alerte.createur.expoPushToken,
        '🔧 Intervention Started',
        `Intervention on ${alerte.machine.nom} has started`,
        { alerteId: id, type: 'ALERT_IN_PROGRESS' },
      );
    }

    return updated;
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
    if (alerte.statut !== AlertStatus.IN_PROGRESS && alerte.statut !== AlertStatus.ACCEPTED) {
      throw new BadRequestException(`L'alerte doit être IN_PROGRESS ou ACCEPTED`);
    }
    const updated = await this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.AWAITING_VALIDATION,
        heureDemandeValidation: new Date(),
      },
    });

    // Notify quality techs in same dept/shift
    const qualityTechs = await this.prisma.user.findMany({
      where: {
        role: 'QUALITY_TECH',
        departementId: alerte.departementId,
        shiftId: alerte.shiftId,
        expoPushToken: { not: null },
      },
      select: { expoPushToken: true },
    });
    const tokens = qualityTechs.map((t) => t.expoPushToken!);
    if (tokens.length > 0) {
      await this.notifications.send(
        tokens,
        '🔍 Validation Required',
        `Alert for ${alerte.machine.nom} needs quality validation`,
        { alerteId: id, type: 'AWAITING_VALIDATION' },
      );
    }

    return updated;
  }

  // ── TechQualite accepte la validation ─────────────────
  async acceptValidation(id: number, validateurId: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.AWAITING_VALIDATION) {
      throw new BadRequestException(`L'alerte doit être AWAITING_VALIDATION`);
    }
    const updated = await this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.BEING_VALIDATED,
        validateurId,
        heureAcceptationQualite: new Date(),
      },
    });

    if (alerte.accepteur?.expoPushToken) {
      await this.notifications.send(
        alerte.accepteur.expoPushToken,
        '🔍 Validation In Progress',
        `Quality tech is validating ${alerte.machine.nom}`,
        { alerteId: id, type: 'BEING_VALIDATED' },
      );
    }

    return updated;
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

    const updated = await this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.CLOSED,
        heureFermeture: new Date(),
      },
    });

    const tokens: string[] = [];
    if (alerte.createur?.expoPushToken) tokens.push(alerte.createur.expoPushToken);
    if (alerte.accepteur?.expoPushToken) tokens.push(alerte.accepteur.expoPushToken);
    if (tokens.length > 0) {
      await this.notifications.send(
        tokens,
        '✅ Alert Closed',
        `${alerte.machine.nom} is back in service`,
        { alerteId: id, type: 'ALERT_CLOSED' },
      );
    }

    return updated;
  }

  // ── TechQualite refuse → retour IN_PROGRESS ───────────
  async reject(id: number, _dto: RejectAlerteDto) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.BEING_VALIDATED) {
      throw new BadRequestException(`L'alerte doit être BEING_VALIDATED`);
    }
    const updated = await this.prisma.alerte.update({
      where: { id },
      data: {
        statut: AlertStatus.IN_PROGRESS,
        validateurId: null,
        heureDemandeValidation: null,
        heureAcceptationQualite: null,
      },
    });

    if (alerte.accepteur?.expoPushToken) {
      await this.notifications.send(
        alerte.accepteur.expoPushToken,
        '❌ Validation Rejected',
        `Quality validation for ${alerte.machine.nom} was rejected. Please resume work.`,
        { alerteId: id, type: 'ALERT_REJECTED' },
      );
    }

    return updated;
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

  // ── Dashboard KPIs ────────────────────────────────────
  async getDashboardStats(opts: {
    dateRange: string;
    department?: string;
    shift?: string;
  }) {
    const DAYS_MAP: Record<string, number> = {
      'Today': 1,
      'Last 7 days': 7,
      'Last 30 days': 30,
      'Last 90 days': 90,
      'This year': 365,
    };
    const daysBack = DAYS_MAP[opts.dateRange] ?? 7;
    const now = new Date();
    const dateStart = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
    const prevStart = new Date(
      dateStart.getTime() - daysBack * 24 * 60 * 60 * 1000,
    );

    // Resolve optional dept / shift IDs
    let deptId: number | undefined;
    let shiftId: number | undefined;
    if (opts.department && opts.department !== 'All') {
      const dept = await this.prisma.departement.findFirst({
        where: { nom: opts.department },
      });
      deptId = dept?.id;
    }
    if (opts.shift && opts.shift !== 'All') {
      const s = await this.prisma.shift.findFirst({
        where: { nom: { contains: opts.shift, mode: 'insensitive' } },
      });
      shiftId = s?.id;
    }

    const baseFilter: Record<string, any> = {};
    if (deptId) baseFilter.departementId = deptId;
    if (shiftId) baseFilter.shiftId = shiftId;

    // Closed alerts: both created AND closed within the period
    const closedWhere: Record<string, any> = {
      ...baseFilter,
      statut: AlertStatus.CLOSED,
      horodatageCreation: { gte: dateStart },
      heureFermeture: { gte: dateStart, lte: now },
    };
    const prevClosedWhere: Record<string, any> = {
      ...baseFilter,
      statut: AlertStatus.CLOSED,
      horodatageCreation: { gte: prevStart, lt: dateStart },
      heureFermeture: { gte: prevStart, lt: dateStart },
    };

    // All alerts in period (for incident counts by shift)
    const allAlertsWhere: Record<string, any> = {
      ...baseFilter,
      horodatageCreation: { gte: dateStart, lte: now },
    };

    // Fetch closed alerts in current period (MTTR = heureFermeture - horodatageCreation)
    const closedAlerts = await this.prisma.alerte.findMany({
      where: closedWhere,
      select: {
        horodatageCreation: true,
        heureFermeture: true,
        departement: { select: { nom: true } },
        shift: { select: { nom: true } },
      },
    });

    const prevCount = await this.prisma.alerte.count({
      where: prevClosedWhere,
    });

    const count = closedAlerts.length;

    // MTTR = full duration from creation to close (minutes)
    const getRepairTime = (a: {
      horodatageCreation: Date;
      heureFermeture: Date | null;
    }) => {
      if (!a.heureFermeture) return 0;
      return Math.round(
        (a.heureFermeture.getTime() - a.horodatageCreation.getTime()) / 60000,
      );
    };

    // Downtime within period: cap start to dateStart so old alerts don't inflate today's downtime
    const getPeriodDowntime = (a: {
      horodatageCreation: Date;
      heureFermeture: Date | null;
    }) => {
      if (!a.heureFermeture) return 0;
      const start = a.horodatageCreation < dateStart ? dateStart : a.horodatageCreation;
      return Math.max(0, Math.round(
        (a.heureFermeture.getTime() - start.getTime()) / 60000,
      ));
    };

    const totalMinutes = closedAlerts.reduce(
      (s, a) => s + getRepairTime(a),
      0,
    );
    const mttr = count > 0 ? Math.round(totalMinutes / count) : 0;
    const downtimeHours = Math.round(
      (closedAlerts.reduce((s, a) => s + getPeriodDowntime(a), 0) / 60) * 10,
    ) / 10;
    const periodHours = daysBack * 24;
    const mtbf =
      count > 0
        ? Math.round((periodHours / count) * 10) / 10
        : periodHours;

    const interventionsTrend =
      prevCount > 0
        ? Math.round(((count - prevCount) / prevCount) * 1000) / 10
        : 0;

    // ── MTTR / MTBF over time ─────────────────────────────
    const byDay = new Map<string, number[]>();
    for (const a of closedAlerts) {
      // Group by heureFermeture (the day the alert was resolved)
      const day = (a.heureFermeture ?? a.horodatageCreation).toISOString().slice(0, 10);
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day)!.push(getRepairTime(a));
    }
    const mttrMtbf = Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, mins]) => {
        const dayMttr = Math.round(
          mins.reduce((s, m) => s + m, 0) / mins.length,
        );
        const totalDowntimeHours = mins.reduce((s, m) => s + m, 0) / 60;
        const uptimeHours = Math.max(0, 24 - totalDowntimeHours);
        const dayMtbf = mins.length > 0 ? Math.round(uptimeHours / mins.length) : 24;
        return { date: date.slice(5), mttr: dayMttr, mtbf: dayMtbf };
      });

    // ── Downtime by department ────────────────────────────
    const deptMap = new Map<
      string,
      { downtime: number; interventions: number }
    >();
    for (const a of closedAlerts) {
      const dept = a.departement.nom;
      if (!deptMap.has(dept)) deptMap.set(dept, { downtime: 0, interventions: 0 });
      const d = deptMap.get(dept)!;
      d.downtime += getRepairTime(a);
      d.interventions += 1;
    }
    const downtimeByDept = Array.from(deptMap.entries()).map(
      ([department, { downtime, interventions: inv }]) => ({
        department,
        downtime: Math.round((downtime / 60) * 10) / 10,
        interventions: inv,
      }),
    );

    // ── Incidents by shift (all alerts in period) ─────────
    const allAlerts = await this.prisma.alerte.findMany({
      where: allAlertsWhere,
      select: { shift: { select: { nom: true } } },
    });
    const SHIFT_COLORS: Record<string, string> = {
      Morning: '#6366f1',
      Afternoon: '#8b5cf6',
      Night: '#ec4899',
    };
    const shiftMap = new Map<string, number>();
    for (const a of allAlerts) {
      const name = a.shift.nom;
      shiftMap.set(name, (shiftMap.get(name) ?? 0) + 1);
    }
    const incidentsByShift = Array.from(shiftMap.entries()).map(
      ([shift, value]) => ({
        shift,
        value,
        color: SHIFT_COLORS[shift] ?? '#94a3b8',
      }),
    );

    // ── Interventions by dept × shift (dynamic shift names) ──
    const allShiftNames = Array.from(
      new Set(closedAlerts.map((a) => a.shift.nom)),
    ).sort();

    const deptShiftMap = new Map<string, Record<string, number>>();
    for (const a of closedAlerts) {
      const dept = a.departement.nom;
      const shift = a.shift.nom;
      if (!deptShiftMap.has(dept)) {
        const empty: Record<string, number> = {};
        for (const s of allShiftNames) empty[s] = 0;
        deptShiftMap.set(dept, empty);
      }
      deptShiftMap.get(dept)![shift] = (deptShiftMap.get(dept)![shift] ?? 0) + 1;
    }
    const interventionsByDeptShift = Array.from(deptShiftMap.entries()).map(
      ([department, shifts]) => ({ department, ...shifts }),
    );

    return {
      kpi: {
        mttr,
        mtbf,
        downtime: downtimeHours,
        interventions: count,
        mttrTrend: interventionsTrend,
        mtbfTrend: -interventionsTrend,
        downtimeTrend: interventionsTrend,
        interventionsTrend,
      },
      mttrMtbf,
      downtimeByDept,
      incidentsByShift,
      shiftNames: allShiftNames,
      interventionsByDeptShift,
    };
  }
}