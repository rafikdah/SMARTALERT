import { Test, TestingModule } from '@nestjs/testing';
import { MachinesService } from './machines.service';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from '../test/mocks/prisma.mock';
import { NotFoundException } from '@nestjs/common';

describe('MachinesService', () => {
  let service: MachinesService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MachinesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<MachinesService>(MachinesService);
  });

  // ── create() ──────────────────────────────────────────

  describe('create()', () => {
    it('should create a machine', async () => {
      prisma.machine.create.mockResolvedValue({
        id: 1, nom: 'CNC-01', etat: 'RUNNING', departementId: 1,
        departement: { nom: 'Production' },
      });

      const result = await service.create({
        nom: 'CNC-01', departementId: 1,
      });

      expect(result.nom).toBe('CNC-01');
      expect(result.etat).toBe('RUNNING');
    });
  });

  // ── findAll() ─────────────────────────────────────────

  describe('findAll()', () => {
    it('should return all machines ordered by name', async () => {
      prisma.machine.findMany.mockResolvedValue([
        { id: 1, nom: 'CNC-01' },
        { id: 2, nom: 'Lathe-02' },
      ]);

      const result = await service.findAll();
      expect(result).toHaveLength(2);
      expect(prisma.machine.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { nom: 'asc' } }),
      );
    });
  });

  // ── findOne() ─────────────────────────────────────────

  describe('findOne()', () => {
    it('should return machine with active alerts', async () => {
      prisma.machine.findUnique.mockResolvedValue({
        id: 1, nom: 'CNC-01', etat: 'IN_MAINTENANCE',
        departement: { id: 1, nom: 'Prod' },
        alertes: [{ id: 1, statut: 'NEW', description: 'Oil leak' }],
      });

      const result = await service.findOne(1);
      expect(result.nom).toBe('CNC-01');
      expect(result.alertes).toHaveLength(1);
    });

    it('should throw NotFoundException for unknown machine', async () => {
      prisma.machine.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ── findStatus() ──────────────────────────────────────

  describe('findStatus()', () => {
    it('should return machines with status info', async () => {
      prisma.machine.findMany.mockResolvedValue([
        { id: 1, nom: 'CNC-01', etat: 'RUNNING', tempsArretCumule: 0 },
        { id: 2, nom: 'Lathe-02', etat: 'IN_MAINTENANCE', tempsArretCumule: 120 },
      ]);

      const result = await service.findStatus();
      expect(result).toHaveLength(2);
    });
  });

  // ── update() ──────────────────────────────────────────

  describe('update()', () => {
    it('should update machine fields', async () => {
      prisma.machine.findUnique.mockResolvedValue({
        id: 1, nom: 'CNC-01', departement: {}, alertes: [],
      });
      prisma.machine.update.mockResolvedValue({
        id: 1, nom: 'CNC-02', departement: { nom: 'Prod' },
      });

      const result = await service.update(1, { nom: 'CNC-02' });
      expect(result.nom).toBe('CNC-02');
    });

    it('should throw NotFoundException for unknown machine', async () => {
      prisma.machine.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, { nom: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ── remove() ──────────────────────────────────────────

  describe('remove()', () => {
    it('should delete machine', async () => {
      prisma.machine.findUnique.mockResolvedValue({
        id: 1, nom: 'CNC-01', departement: {}, alertes: [],
      });
      prisma.machine.delete.mockResolvedValue({});

      const result = await service.remove(1);
      expect(result.message).toContain('supprimée');
    });

    it('should throw NotFoundException for non-existent machine', async () => {
      prisma.machine.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ── getStats() ────────────────────────────────────────

  describe('getStats()', () => {
    it('should return total machine count', async () => {
      prisma.machine.count.mockResolvedValue(15);

      const stats = await service.getStats();
      expect(stats.total).toBe(15);
    });
  });
});
