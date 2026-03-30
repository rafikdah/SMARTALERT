import { Injectable } from '@nestjs/common';
import { AlertStatus, NiveauEscalade } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EscalationService {
  constructor(private prisma: PrismaService) {}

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
    }
  }
}
