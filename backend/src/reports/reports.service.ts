import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface MachinePerf {
  machineId: number;
  nom: string;
  departement: string;
  interventions: number;
  downtimeMinutes: number;
  mttr: number;
  mtbf: number;
}

export interface TechPerf {
  technicienId: number;
  nom: string;
  prenom: string;
  departement: string;
  shift: string;
  interventions: number;
  avgDureeMinutes: number;
  totalDureeMinutes: number;
}

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getMachinePerformance(departementNom?: string): Promise<MachinePerf[]> {
    const where = departementNom ? { departement: { nom: departementNom } } : {};

    const machines = await this.prisma.machine.findMany({
      where,
      include: {
        departement: true,
        alertes: {
          where: { statut: 'CLOSED' },
          include: { intervention: true },
        },
      },
    });

    const results: MachinePerf[] = machines.map((m) => {
      const alertesClosed = m.alertes.filter((a) => a.heureFermeture && a.horodatageCreation);
      const interventions = alertesClosed.length;

      const downtimeMinutes = alertesClosed.reduce((sum, a) => {
        if (!a.heureFermeture || !a.horodatageCreation) return sum;
        const duree = (new Date(a.heureFermeture).getTime() - new Date(a.horodatageCreation).getTime()) / 60000;
        return sum + duree;
      }, 0);

      const mttr = interventions > 0 ? downtimeMinutes / interventions : 0;

      // MTBF : (période totale - downtime) / nombre d'incidents
      // On prend comme période la distance entre la 1ère et dernière alerte + downtime
      let mtbf = 0;
      if (alertesClosed.length > 0) {
        const dates = alertesClosed.map((a) => new Date(a.horodatageCreation).getTime());
        const first = Math.min(...dates);
        const last = Math.max(...dates);
        const periodMinutes = (last - first) / 60000 + downtimeMinutes;
        const uptime = Math.max(0, periodMinutes - downtimeMinutes);
        mtbf = interventions > 0 ? uptime / 60 / interventions : 0;
      }

      return {
        machineId: m.id,
        nom: m.nom,
        departement: m.departement.nom,
        interventions,
        downtimeMinutes: Math.round(downtimeMinutes),
        mttr: Math.round(mttr),
        mtbf: parseFloat(mtbf.toFixed(2)),
      };
    });

    return results.sort((a, b) => b.downtimeMinutes - a.downtimeMinutes);
  }

  async getTechnicianPerformance(departementNom?: string, shiftNom?: string): Promise<TechPerf[]> {
    const where: any = { role: 'MAINTENANCE_TECH' };
    if (departementNom) where.departement = { nom: departementNom };
    if (shiftNom)       where.shift       = { nom: shiftNom };

    const techs = await this.prisma.user.findMany({
      where,
      include: {
        departement: true,
        shift: true,
        interventions: {
          include: { alerte: { select: { statut: true } } },
        },
      },
    });

    const results: TechPerf[] = techs.map((t) => {
      const doneInterventions = t.interventions.filter(
        (i) => i.alerte.statut === 'CLOSED' && i.dureeMinutes != null,
      );
      const totalDuree = doneInterventions.reduce((s, i) => s + (i.dureeMinutes ?? 0), 0);
      const avgDuree = doneInterventions.length > 0 ? totalDuree / doneInterventions.length : 0;

      return {
        technicienId: t.id,
        nom: t.nom,
        prenom: t.prenom,
        departement: t.departement.nom,
        shift: t.shift.nom,
        interventions: doneInterventions.length,
        avgDureeMinutes: Math.round(avgDuree),
        totalDureeMinutes: totalDuree,
      };
    });

    return results.sort((a, b) => b.interventions - a.interventions);
  }
}
