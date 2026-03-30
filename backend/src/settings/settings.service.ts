import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartementDto } from './dto/create-departement.dto';
import { CreateShiftDto } from './dto/create-shift.dto';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async createDepartement(dto: CreateDepartementDto) {
    return this.prisma.departement.create({ data: dto });
  }

  async findAllDepartements() {
    return this.prisma.departement.findMany({
      include: { _count: { select: { users: true, machines: true } } },
      orderBy: { nom: 'asc' },
    });
  }

  async updateDepartement(id: number, dto: CreateDepartementDto) {
    const dept = await this.prisma.departement.findUnique({ where: { id } });
    if (!dept) {
      throw new NotFoundException(`Département #${id} introuvable`);
    }
    return this.prisma.departement.update({ where: { id }, data: dto });
  }

  async removeDepartement(id: number) {
    const dept = await this.prisma.departement.findUnique({ where: { id } });
    if (!dept) {
      throw new NotFoundException(`Département #${id} introuvable`);
    }
    await this.prisma.departement.delete({ where: { id } });
    return { message: `Département #${id} supprimé avec succès` };
  }

  async createShift(dto: CreateShiftDto) {
    return this.prisma.shift.create({
      data: {
        nom: dto.nom,
        heureDebut: new Date(dto.heureDebut),
        heureFin: new Date(dto.heureFin),
      },
    });
  }

  async findAllShifts() {
    return this.prisma.shift.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { nom: 'asc' },
    });
  }

  async updateShift(id: number, dto: CreateShiftDto) {
    const shift = await this.prisma.shift.findUnique({ where: { id } });
    if (!shift) {
      throw new NotFoundException(`Shift #${id} introuvable`);
    }
    return this.prisma.shift.update({
      where: { id },
      data: {
        nom: dto.nom,
        heureDebut: new Date(dto.heureDebut),
        heureFin: new Date(dto.heureFin),
      },
    });
  }

  async removeShift(id: number) {
    const shift = await this.prisma.shift.findUnique({ where: { id } });
    if (!shift) {
      throw new NotFoundException(`Shift #${id} introuvable`);
    }
    await this.prisma.shift.delete({ where: { id } });
    return { message: `Shift #${id} supprimé avec succès` };
  }
}
