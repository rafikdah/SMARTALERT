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

  async create(dto: CreateAlerteDto, createurId: number) {
    const machine = await this.prisma.machine.findUnique({
      where: { id: dto.machineId },
    });
    if (!machine) {
      throw new NotFoundException(`Machine #${dto.machineId} introuvable`);
    }

    const alerte = await this.prisma.alerte.create({
      data: { ...dto, createurId },
      include: {
        machine: { select: { id: true, nom: true } },
        createur: { select: { id: true, nom: true, role: true } },
      },
    });

    await this.prisma.machine.update({
      where: { id: dto.machineId },
      data: { etat: MachineStatus.IN_MAINTENANCE },
    });

    return alerte;
  }

  async findAll(statut?: AlertStatus) {
    return this.prisma.alerte.findMany({
      where: statut ? { statut } : {},
      include: {
        machine: { select: { id: true, nom: true, etat: true } },
        createur: { select: { id: true, nom: true, role: true } },
        accepteur: { select: { id: true, nom: true, role: true } },
        validateur: { select: { id: true, nom: true, role: true } },
        intervention: true,
      },
      orderBy: { horodatageCreation: 'desc' },
    });
  }

  async findOne(id: number) {
    const alerte = await this.prisma.alerte.findUnique({
      where: { id },
      include: {
        machine: { select: { id: true, nom: true, etat: true } },
        createur: { select: { id: true, nom: true, role: true } },
        accepteur: { select: { id: true, nom: true, role: true } },
        validateur: { select: { id: true, nom: true, role: true } },
        intervention: true,
        escalades: true,
      },
    });
    if (!alerte) {
      throw new NotFoundException(`Alerte #${id} introuvable`);
    }
    return alerte;
  }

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

  async start(id: number, technicienId: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.ACCEPTED) {
      throw new BadRequestException(`L'alerte doit être en statut ACCEPTED`);
    }

    await this.prisma.intervention.create({
      data: {
        alerteId: id,
        technicienId,
        heureDebut: new Date(),
        descriptionPanne: '',
        causeRacine: '',
        solution: '',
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

  async updateDetails(
    id: number,
    details: {
      descriptionPanne: string;
      causeRacine: string;
      solution: string;
      piecesUtilisees?: string;
    },
  ) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.IN_PROGRESS) {
      throw new BadRequestException(`L'alerte doit être IN_PROGRESS`);
    }
    return this.prisma.intervention.update({
      where: { alerteId: id },
      data: { ...details },
    });
  }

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

  async validate(id: number) {
    const alerte = await this.findOne(id);
    if (alerte.statut !== AlertStatus.BEING_VALIDATED) {
      throw new BadRequestException(`L'alerte doit être BEING_VALIDATED`);
    }

    await this.prisma.intervention.update({
      where: { alerteId: id },
      data: { heureFin: new Date() },
    });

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
  async remove(id: number) {
    await this.findOne(id);
  
    // Supprimer l'intervention liée d'abord
    await this.prisma.intervention.deleteMany({
      where: { alerteId: id }
    });
  
    // Supprimer les escalades liées
    await this.prisma.escalade.deleteMany({
      where: { alerteId: id }
    });
  
    // Supprimer l'alerte
    await this.prisma.alerte.delete({ where: { id } });
  
    return { message: `Alerte #${id} supprimée avec succès` };
  }
  async findHistory(filters: {
    machineId?: number;
    statut?: AlertStatus;
    dateDebut?: string;
    dateFin?: string;
  }) {
    return this.prisma.alerte.findMany({
      where: {
        ...(filters.machineId && { machineId: filters.machineId }),
        ...(filters.statut && { statut: filters.statut }),
        ...(filters.dateDebut &&
          filters.dateFin && {
            horodatageCreation: {
              gte: new Date(filters.dateDebut),
              lte: new Date(filters.dateFin),
            },
          }),
      },
      include: {
        machine: { select: { nom: true } },
        createur: { select: { nom: true, role: true } },
        intervention: true,
      },
      orderBy: { horodatageCreation: 'desc' },
    });
  }
}
