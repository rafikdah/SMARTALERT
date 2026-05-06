import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const ALLOWED_CREATIONS: Partial<Record<Role, Role[]>> = {
  [Role.PLANT_MANAGER]: [
    Role.PRODUCTION_MANAGER,
    Role.MAINTENANCE_MANAGER,
    Role.QUALITY_MANAGER,
  ],
  [Role.PRODUCTION_MANAGER]: [Role.TEAM_LEADER],
  [Role.MAINTENANCE_MANAGER]: [Role.MAINTENANCE_TECH],
  [Role.QUALITY_MANAGER]: [Role.QUALITY_TECH],
  [Role.TEAM_LEADER]: [Role.OPERATOR],
};

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateUserDto, currentUser: { id: number; role: Role }) {
    const allowed = ALLOWED_CREATIONS[currentUser.role] || [];
    if (!allowed.includes(dto.role)) {
      throw new ForbiddenException(
        `${currentUser.role} ne peut pas créer un ${dto.role}`,
      );
    }

    if (currentUser.role === Role.TEAM_LEADER) {
      const leader = await this.prisma.user.findUnique({
        where: { id: currentUser.id },
      });
      if (!leader) {
        throw new NotFoundException('Utilisateur authentifié introuvable');
      }
      if (dto.departementId !== leader.departementId) {
        throw new ForbiddenException(
          'Un team leader ne peut créer des opérateurs que dans son département',
        );
      }
    }

    const exists = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, { matricule: dto.matricule }],
      },
    });
    if (exists) {
      throw new ConflictException('Email ou matricule déjà utilisé');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const { password, ...data } = dto;

    return this.prisma.user.create({
      data: { ...data, passwordHash },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        matricule: true,
        role: true,
        departementId: true,
        shiftId: true,
        createdAt: true,
      },
    });
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        matricule: true,
        role: true,
        present: true,
        departementId: true,
        departement: { select: { id: true, nom: true } },
        shiftId: true,
        shift: { select: { id: true, nom: true } },
        createdAt: true,
      },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        matricule: true,
        role: true,
        present: true,
        departement: { select: { id: true, nom: true } },
        shift: { select: { id: true, nom: true } },
        createdAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException(`Utilisateur #${id} introuvable`);
    }
    return user;
  }

  async findGrouped() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        matricule: true,
        role: true,
        present: true,
      },
    });

    type UserItem = (typeof users)[number];
    const initial: Record<string, UserItem[]> = {};
    return users.reduce((acc: Record<string, UserItem[]>, user: UserItem) => {
      if (!acc[user.role]) {
        acc[user.role] = [];
      }
      acc[user.role].push(user);
      return acc;
    }, initial);
  }

  async update(id: number, dto: UpdateUserDto) {
    await this.findOne(id);
    const data: any = { ...dto };
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, 10);
      delete data.password;
    }
    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        matricule: true,
        role: true,
        updatedAt: true,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.user.delete({ where: { id } });
    return { message: `Utilisateur #${id} supprimé avec succès` };
  }

  // ── Statistiques des utilisateurs ─────────────────────
  async getStats() {
    const [maintenanceTechs, qualityTechs, teamLeaders, operators, maintenanceManagers, qualityManagers, productionManagers] = await Promise.all([
      this.prisma.user.count({ where: { role: 'MAINTENANCE_TECH' } }),
      this.prisma.user.count({ where: { role: 'QUALITY_TECH' } }),
      this.prisma.user.count({ where: { role: 'TEAM_LEADER' } }),
      this.prisma.user.count({ where: { role: 'OPERATOR' } }),
      this.prisma.user.count({ where: { role: 'MAINTENANCE_MANAGER' } }),
      this.prisma.user.count({ where: { role: 'QUALITY_MANAGER' } }),
      this.prisma.user.count({ where: { role: 'PRODUCTION_MANAGER' } }),
    ]);

    return { maintenanceTechs, qualityTechs, teamLeaders, operators, maintenanceManagers, qualityManagers, productionManagers };
  }
  
}
