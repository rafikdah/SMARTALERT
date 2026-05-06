import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from '../test/mocks/prisma.mock';
import {
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  // ── create() ──────────────────────────────────────────

  describe('create()', () => {
    const baseDto = {
      nom: 'Doe', prenom: 'John', email: 'john@test.com',
      matricule: 'OP002', password: 'pass123456',
      role: 'OPERATOR' as any, departementId: 1, shiftId: 1,
    };

    it('should create user when role hierarchy allows it', async () => {
      prisma.user.findFirst.mockResolvedValue(null); // no duplicate
      prisma.user.findUnique.mockResolvedValue({
        id: 10, departementId: 1,
      }); // TEAM_LEADER's own record
      prisma.user.create.mockResolvedValue({
        id: 2, nom: 'Doe', prenom: 'John', email: 'john@test.com',
        matricule: 'OP002', role: 'OPERATOR', departementId: 1, shiftId: 1,
      });

      const result = await service.create(baseDto, {
        id: 10, role: 'TEAM_LEADER' as any,
      });

      expect(result.role).toBe('OPERATOR');
      expect(prisma.user.create).toHaveBeenCalled();
    });

    it('should throw ForbiddenException when role hierarchy disallows creation', async () => {
      const dto = { ...baseDto, role: 'PLANT_MANAGER' as any };

      await expect(
        service.create(dto, { id: 1, role: 'TEAM_LEADER' as any }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when TEAM_LEADER creates operator in different dept', async () => {
      const dto = { ...baseDto, departementId: 99 };
      prisma.user.findUnique.mockResolvedValue({
        id: 10, departementId: 1,
      });

      await expect(
        service.create(dto, { id: 10, role: 'TEAM_LEADER' as any }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when email or matricule already exists', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 10, departementId: 1,
      }); // TEAM_LEADER's own record for dept check
      prisma.user.findFirst.mockResolvedValue({ id: 99 }); // duplicate found

      await expect(
        service.create(baseDto, { id: 10, role: 'TEAM_LEADER' as any }),
      ).rejects.toThrow(ConflictException);
    });

    it('should allow PLANT_MANAGER to create PRODUCTION_MANAGER', async () => {
      const dto = { ...baseDto, role: 'PRODUCTION_MANAGER' as any };
      prisma.user.findFirst.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 3, ...dto, passwordHash: 'hashed',
      });

      const result = await service.create(dto, {
        id: 1, role: 'PLANT_MANAGER' as any,
      });

      expect(prisma.user.create).toHaveBeenCalled();
    });

    it('should allow MAINTENANCE_MANAGER to create MAINTENANCE_TECH', async () => {
      const dto = { ...baseDto, role: 'MAINTENANCE_TECH' as any };
      prisma.user.findFirst.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({ id: 4, ...dto });

      await service.create(dto, {
        id: 1, role: 'MAINTENANCE_MANAGER' as any,
      });

      expect(prisma.user.create).toHaveBeenCalled();
    });
  });

  // ── findAll() ─────────────────────────────────────────

  describe('findAll()', () => {
    it('should return all users', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 1, nom: 'A' },
        { id: 2, nom: 'B' },
      ]);

      const result = await service.findAll();
      expect(result).toHaveLength(2);
    });
  });

  // ── findOne() ─────────────────────────────────────────

  describe('findOne()', () => {
    it('should return user by id', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1, nom: 'Test', role: 'OPERATOR',
      });

      const result = await service.findOne(1);
      expect(result.id).toBe(1);
    });

    it('should throw NotFoundException for unknown user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ── update() ──────────────────────────────────────────

  describe('update()', () => {
    it('should update user fields', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1, nom: 'Old', role: 'OPERATOR',
      });
      prisma.user.update.mockResolvedValue({
        id: 1, nom: 'New', role: 'OPERATOR',
      });

      const result = await service.update(1, { nom: 'New' });
      expect(result.nom).toBe('New');
    });

    it('should hash password when updating password', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1, nom: 'Test', role: 'OPERATOR',
      });
      prisma.user.update.mockResolvedValue({ id: 1, nom: 'Test' });

      await service.update(1, { password: 'newpass123' } as any);

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            passwordHash: expect.any(String),
          }),
        }),
      );
      // password field should not be in data
      const callData = prisma.user.update.mock.calls[0][0].data;
      expect(callData).not.toHaveProperty('password');
    });
  });

  // ── remove() ──────────────────────────────────────────

  describe('remove()', () => {
    it('should delete user', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, nom: 'Test' });
      prisma.user.delete.mockResolvedValue({});

      const result = await service.remove(1);
      expect(result.message).toContain('supprimé');
    });

    it('should throw NotFoundException for non-existent user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ── getStats() ────────────────────────────────────────

  describe('getStats()', () => {
    it('should return counts by role', async () => {
      prisma.user.count
        .mockResolvedValueOnce(5)   // maintenanceTechs
        .mockResolvedValueOnce(3)   // qualityTechs
        .mockResolvedValueOnce(2)   // teamLeaders
        .mockResolvedValueOnce(10)  // operators
        .mockResolvedValueOnce(1)   // maintenanceManagers
        .mockResolvedValueOnce(1)   // qualityManagers
        .mockResolvedValueOnce(1);  // productionManagers

      const stats = await service.getStats();

      expect(stats.maintenanceTechs).toBe(5);
      expect(stats.operators).toBe(10);
    });
  });

  // ── findGrouped() ─────────────────────────────────────

  describe('findGrouped()', () => {
    it('should group users by role', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 1, nom: 'A', role: 'OPERATOR' },
        { id: 2, nom: 'B', role: 'OPERATOR' },
        { id: 3, nom: 'C', role: 'MAINTENANCE_TECH' },
      ]);

      const result = await service.findGrouped();

      expect(result['OPERATOR']).toHaveLength(2);
      expect(result['MAINTENANCE_TECH']).toHaveLength(1);
    });
  });
});
