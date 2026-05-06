import { Injectable } from '@nestjs/common';
import { AlertStatus, NiveauEscalade } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class EscalationService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async checkEscalades() {
    const now = new Date();

    const alertesNew = await this.prisma.alerte.findMany({
      where: {
        statut: AlertStatus.NEW,
        horodatageCreation: {
          lt: new Date(now.getTime() - 3 * 60 * 1000),
        },
      },
    });

    for (const alerte of alertesNew) {
      const dejaNotifie = await this.prisma.escalade.findUnique({
        where: {
          alerteId_niveau: {
            alerteId: alerte.id,
            niveau: NiveauEscalade.TEAM_LEADER_ALERTE,
          },
        },
      });

      if (!dejaNotifie) {
        await this.prisma.escalade.create({
          data: {
            alerteId: alerte.id,
            niveau: NiveauEscalade.TEAM_LEADER_ALERTE,
          },
        });
        console.log(`⚠️ Alerte #${alerte.id} — TeamLeader notifié`);

        // Notify team leaders in same dept
        const teamLeaders = await this.prisma.user.findMany({
          where: {
            role: 'TEAM_LEADER',
            departementId: alerte.departementId,
            expoPushToken: { not: null },
          },
          select: { expoPushToken: true },
        });
        const tokens = teamLeaders.map((u) => u.expoPushToken!);
        if (tokens.length > 0) {
          await this.notifications.send(
            tokens,
            '⚠️ Unaccepted Alert',
            `Alert #${alerte.id} has not been accepted for 3+ minutes`,
            { alerteId: alerte.id, type: 'ESCALADE_TEAM_LEADER' },
          );
        }
      }
    }

    const alertes20min = await this.prisma.alerte.findMany({
      where: {
        statut: AlertStatus.IN_PROGRESS,
        heureDebutIntervention: {
          lt: new Date(now.getTime() - 20 * 60 * 1000),
        },
      },
    });

    for (const alerte of alertes20min) {
      const dejaNotifie = await this.prisma.escalade.findUnique({
        where: {
          alerteId_niveau: {
            alerteId: alerte.id,
            niveau: NiveauEscalade.MAINTENANCE_MGR_ALERTE,
          },
        },
      });

      if (!dejaNotifie) {
        await this.prisma.escalade.create({
          data: {
            alerteId: alerte.id,
            niveau: NiveauEscalade.MAINTENANCE_MGR_ALERTE,
          },
        });
        console.log(`🔴 Alerte #${alerte.id} — MaintenanceManager notifié`);

        // Notify maintenance managers in same dept
        const managers = await this.prisma.user.findMany({
          where: {
            role: 'MAINTENANCE_MANAGER',
            departementId: alerte.departementId,
            expoPushToken: { not: null },
          },
          select: { expoPushToken: true },
        });
        const tokens = managers.map((u) => u.expoPushToken!);
        if (tokens.length > 0) {
          await this.notifications.send(
            tokens,
            '🔴 Long Intervention',
            `Alert #${alerte.id} has been in progress for 20+ minutes`,
            { alerteId: alerte.id, type: 'ESCALADE_MAINTENANCE_MGR' },
          );
        }
      }
    }

    const alertes1h = await this.prisma.alerte.findMany({
      where: {
        statut: AlertStatus.IN_PROGRESS,
        niveauEscalade: { not: NiveauEscalade.LATE },
        heureDebutIntervention: {
          lt: new Date(now.getTime() - 60 * 60 * 1000),
        },
      },
    });

    for (const alerte of alertes1h) {
      await this.prisma.alerte.update({
        where: { id: alerte.id },
        data: { niveauEscalade: NiveauEscalade.LATE },
      });

      await this.prisma.escalade.upsert({
        where: {
          alerteId_niveau: {
            alerteId: alerte.id,
            niveau: NiveauEscalade.LATE,
          },
        },
        update: {},
        create: {
          alerteId: alerte.id,
          niveau: NiveauEscalade.LATE,
        },
      });
      console.log(`🚨 Alerte #${alerte.id} — LATE`);

      // Notify maintenance managers in same dept
      const managers = await this.prisma.user.findMany({
        where: {
          role: 'MAINTENANCE_MANAGER',
          departementId: alerte.departementId,
          expoPushToken: { not: null },
        },
        select: { expoPushToken: true },
      });
      const lateTokens = managers.map((u) => u.expoPushToken!);
      if (lateTokens.length > 0) {
        await this.notifications.send(
          lateTokens,
          '🚨 Alert LATE',
          `Alert #${alerte.id} has been running for over 1 hour`,
          { alerteId: alerte.id, type: 'ESCALADE_LATE' },
        );
      }
    }

    const alertes24h = await this.prisma.alerte.findMany({
      where: {
        statut: AlertStatus.IN_PROGRESS,
        niveauEscalade: { not: NiveauEscalade.CRITICAL },
        heureDebutIntervention: {
          lt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        },
      },
    });

    for (const alerte of alertes24h) {
      await this.prisma.alerte.update({
        where: { id: alerte.id },
        data: { niveauEscalade: NiveauEscalade.CRITICAL },
      });

      await this.prisma.escalade.upsert({
        where: {
          alerteId_niveau: {
            alerteId: alerte.id,
            niveau: NiveauEscalade.CRITICAL,
          },
        },
        update: {},
        create: {
          alerteId: alerte.id,
          niveau: NiveauEscalade.CRITICAL,
        },
      });
      console.log(`💀 Alerte #${alerte.id} — CRITICAL`);

      // Notify plant managers
      const plantManagers = await this.prisma.user.findMany({
        where: {
          role: 'PLANT_MANAGER',
          expoPushToken: { not: null },
        },
        select: { expoPushToken: true },
      });
      const critTokens = plantManagers.map((u) => u.expoPushToken!);
      if (critTokens.length > 0) {
        await this.notifications.send(
          critTokens,
          '💀 Alert CRITICAL',
          `Alert #${alerte.id} has been running for over 24 hours`,
          { alerteId: alerte.id, type: 'ESCALADE_CRITICAL' },
        );
      }
    }
  }
}
