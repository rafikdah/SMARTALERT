import { Test, TestingModule } from '@nestjs/testing';
import { SettingsService } from './settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from '../test/mocks/prisma.mock';
import { NotFoundException } from '@nestjs/common';

describe('SettingsService', () => {
  let service: SettingsService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SettingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<SettingsService>(SettingsService);
  });

  // ── Departements ──────────────────────────────────────

  describe('createDepartement()', () => {
    it('should create a departement', async () => {
      prisma.departement.create.mockResolvedValue({ id: 1, nom: 'Production' });

      const result = await service.createDepartement({ nom: 'Production' });
      expect(result.nom).toBe('Production');
    });
  });

  describe('findAllDepartements()', () => {
    it('should return all departements with counts', async () => {
      prisma.departement.findMany.mockResolvedValue([
        { id: 1, nom: 'Production', _count: { users: 5, machines: 3 } },
        { id: 2, nom: 'Quality', _count: { users: 2, machines: 1 } },
      ]);

      const result = await service.findAllDepartements();
      expect(result).toHaveLength(2);
    });
  });

  describe('updateDepartement()', () => {
    it('should update departement name', async () => {
      prisma.departement.findUnique.mockResolvedValue({ id: 1, nom: 'Old' });
      prisma.departement.update.mockResolvedValue({ id: 1, nom: 'New' });

      const result = await service.updateDepartement(1, { nom: 'New' });
      expect(result.nom).toBe('New');
    });

    it('should throw NotFoundException for unknown departement', async () => {
      prisma.departement.findUnique.mockResolvedValue(null);

      await expect(
        service.updateDepartement(999, { nom: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeDepartement()', () => {
    it('should delete departement', async () => {
      prisma.departement.findUnique.mockResolvedValue({ id: 1, nom: 'Prod' });
      prisma.departement.delete.mockResolvedValue({});

      const result = await service.removeDepartement(1);
      expect(result.message).toContain('supprimé');
    });

    it('should throw NotFoundException for non-existent departement', async () => {
      prisma.departement.findUnique.mockResolvedValue(null);

      await expect(service.removeDepartement(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ── Shifts ────────────────────────────────────────────

  describe('createShift()', () => {
    it('should create a shift', async () => {
      prisma.shift.create.mockResolvedValue({
        id: 1, nom: 'Matin',
        heureDebut: new Date('2024-01-01T06:00:00'),
        heureFin: new Date('2024-01-01T14:00:00'),
      });

      const result = await service.createShift({
        nom: 'Matin',
        heureDebut: '2024-01-01T06:00:00',
        heureFin: '2024-01-01T14:00:00',
      });

      expect(result.nom).toBe('Matin');
    });
  });

  describe('findAllShifts()', () => {
    it('should return all shifts with user counts', async () => {
      prisma.shift.findMany.mockResolvedValue([
        { id: 1, nom: 'Matin', _count: { users: 10 } },
        { id: 2, nom: 'Soir', _count: { users: 8 } },
      ]);

      const result = await service.findAllShifts();
      expect(result).toHaveLength(2);
    });
  });

  describe('updateShift()', () => {
    it('should update shift', async () => {
      prisma.shift.findUnique.mockResolvedValue({ id: 1, nom: 'Matin' });
      prisma.shift.update.mockResolvedValue({
        id: 1, nom: 'Matin Updated',
      });

      const result = await service.updateShift(1, {
        nom: 'Matin Updated',
        heureDebut: '2024-01-01T07:00:00',
        heureFin: '2024-01-01T15:00:00',
      });

      expect(result.nom).toBe('Matin Updated');
    });

    it('should throw NotFoundException for unknown shift', async () => {
      prisma.shift.findUnique.mockResolvedValue(null);

      await expect(
        service.updateShift(999, {
          nom: 'X', heureDebut: '2024-01-01T06:00:00', heureFin: '2024-01-01T14:00:00',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeShift()', () => {
    it('should delete shift', async () => {
      prisma.shift.findUnique.mockResolvedValue({ id: 1, nom: 'Matin' });
      prisma.shift.delete.mockResolvedValue({});

      const result = await service.removeShift(1);
      expect(result.message).toContain('supprimé');
    });

    it('should throw NotFoundException for non-existent shift', async () => {
      prisma.shift.findUnique.mockResolvedValue(null);

      await expect(service.removeShift(999)).rejects.toThrow(NotFoundException);
    });
  });
});
