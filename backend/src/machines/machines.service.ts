import { Injectable, NotFoundException } from '@nestjs/common';
import { AlertStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMachineDto } from './dto/create-machine.dto';
import { UpdateMachineDto } from './dto/update-machine.dto';

@Injectable()
export class MachinesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateMachineDto) {
    return this.prisma.machine.create({
      data: dto,
      include: { departement: { select: { nom: true } } },
    });
  }

  async findAll() {
    return this.prisma.machine.findMany({
      include: { departement: { select: { id: true, nom: true } } },
      orderBy: { nom: 'asc' },
    });
  }

  async findOne(id: number) {
    const machine = await this.prisma.machine.findUnique({
      where: { id },
      include: {
        departement: { select: { id: true, nom: true } },
        alertes: {
          where: {
            statut: { notIn: [AlertStatus.CLOSED, AlertStatus.REJECTED] },
          },
          select: { id: true, statut: true, description: true },
        },
      },
    });
    if (!machine) {
      throw new NotFoundException(`Machine #${id} introuvable`);
    }
    return machine;
  }

  async findStatus() {
    return this.prisma.machine.findMany({
      select: {
        id: true,
        nom: true,
        etat: true,
        tempsArretCumule: true,
        departement: { select: { nom: true } },
      },
      orderBy: { etat: 'asc' },
    });
  }

  async update(id: number, dto: UpdateMachineDto) {
    await this.findOne(id);
    return this.prisma.machine.update({
      where: { id },
      data: dto,
      include: { departement: { select: { nom: true } } },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.machine.delete({ where: { id } });
    return { message: `Machine #${id} supprimée avec succès` };
  }

  // ── Statistiques des machines ─────────────────────────
  async getStats() {
    const total = await this.prisma.machine.count();
    return { total };
  }
}
