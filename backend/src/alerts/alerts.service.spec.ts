import { Test, TestingModule } from '@nestjs/testing';
import { AlertsService } from './alerts.service';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from '../test/mocks/prisma.mock';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('AlertsService', () => {
  let service: AlertsService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AlertsService>(AlertsService);
  });

  // ── create() ──────────────────────────────────────────

  describe('create()', () => {
    it('should create an alert and set machine to IN_MAINTENANCE', async () => {
      prisma.machine.findUnique.mockResolvedValue({
        id: 1, nom: 'CNC-01', departement: { id: 1, nom: 'Prod' },
      });
      prisma.user.findUnique.mockResolvedValue({
        shiftId: 1, departementId: 1, nom: 'Dupont', prenom: 'Jean',
      });
      prisma.alerte.create.mockResolvedValue({
        id: 1, description: 'Oil leak', statut: 'NEW',
        machineId: 1, departementId: 1, shiftId: 1,
        machine: { id: 1, nom: 'CNC-01' },
        createur: { id: 5, nom: 'Dupont', role: 'OPERATOR' },
        departement: { id: 1, nom: 'Prod' },
        shift: { id: 1, nom: 'Matin' },
      });
      prisma.machine.update.mockResolvedValue({});
      prisma.user.findMany.mockResolvedValue([]); // no techs for notification

      const result = await service.create({ machineId: 1, description: 'Oil leak' }, 5);

      expect(result.statut).toBe('NEW');
      expect(prisma.machine.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { etat: 'IN_MAINTENANCE' },
      });
    });

    it('should throw NotFoundException for unknown machine', async () => {
      prisma.machine.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ machineId: 999, description: 'Test' }, 5),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException for unknown user', async () => {
      prisma.machine.findUnique.mockResolvedValue({ id: 1, nom: 'CNC-01' });
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ machineId: 1, description: 'Test' }, 999),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ── findOne() ─────────────────────────────────────────

  describe('findOne()', () => {
    it('should return the alert with relations', async () => {
      const mockAlert = {
        id: 1, description: 'Leak', statut: 'NEW',
        machine: { id: 1, nom: 'CNC-01', etat: 'IN_MAINTENANCE' },
        createur: { id: 5, nom: 'Dupont', role: 'OPERATOR' },
        accepteur: null, validateur: null,
        intervention: null, escalades: [],
      };
      prisma.alerte.findUnique.mockResolvedValue(mockAlert);

      const result = await service.findOne(1);
      expect(result).toEqual(mockAlert);
    });

    it('should throw NotFoundException for non-existent alert', async () => {
      prisma.alerte.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ── accept() ──────────────────────────────────────────

  describe('accept()', () => {
    it('should transition NEW -> ACCEPTED and record accepteur', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW', machineId: 1,
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'ACCEPTED', accepteurId: 10,
      });

      const result = await service.accept(1, 10);

      expect(result.statut).toBe('ACCEPTED');
      expect(prisma.alerte.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            statut: 'ACCEPTED',
            accepteurId: 10,
            heureAcceptation: expect.any(Date),
          }),
        }),
      );
    });

    it('should throw BadRequestException if alert is not NEW', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });

      await expect(service.accept(1, 10)).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException for non-existent alert', async () => {
      prisma.alerte.findUnique.mockResolvedValue(null);

      await expect(service.accept(999, 10)).rejects.toThrow(NotFoundException);
    });
  });

  // ── start() ───────────────────────────────────────────

  describe('start()', () => {
    it('should transition ACCEPTED -> IN_PROGRESS and create intervention', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'ACCEPTED', machineId: 1,
        machine: {}, createur: {}, accepteur: { id: 10 },
        validateur: null, intervention: null, escalades: [],
      });
      prisma.intervention.create.mockResolvedValue({ id: 1 });
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS',
      });

      const result = await service.start(1, 10);

      expect(result.statut).toBe('IN_PROGRESS');
      expect(prisma.intervention.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            alerteId: 1,
            technicienId: 10,
            heureDebut: expect.any(Date),
          }),
        }),
      );
    });

    it('should throw BadRequestException if alert is not ACCEPTED', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });

      await expect(service.start(1, 10)).rejects.toThrow(BadRequestException);
    });
  });

  // ── updateDetails() ───────────────────────────────────

  describe('updateDetails()', () => {
    it('should update intervention details', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS',
        machine: {}, createur: {}, accepteur: {},
        validateur: null, intervention: null, escalades: [],
      });
      prisma.intervention.findFirst.mockResolvedValue({
        id: 10, alerteId: 1, heureDebut: new Date(Date.now() - 30 * 60000),
      });
      prisma.intervention.update.mockResolvedValue({
        id: 10, descriptionPanne: 'Broken belt', causeRacine: 'Wear',
        solution: 'Replaced', piecesUtilisees: 'Belt v2',
      });

      const result = await service.updateDetails(1, {
        descriptionPanne: 'Broken belt',
        causeRacine: 'Wear',
        solution: 'Replaced',
        piecesUtilisees: 'Belt v2',
      });

      expect(result.descriptionPanne).toBe('Broken belt');
      expect(prisma.intervention.update).toHaveBeenCalled();
    });

    it('should throw BadRequestException if alert is not IN_PROGRESS', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });

      await expect(
        service.updateDetails(1, { descriptionPanne: 'x', causeRacine: 'y', solution: 'z' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ── requestValidation() ───────────────────────────────

  describe('requestValidation()', () => {
    it('should transition IN_PROGRESS -> AWAITING_VALIDATION', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS',
        machine: {}, createur: {}, accepteur: {},
        validateur: null, intervention: null, escalades: [],
      });
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'AWAITING_VALIDATION',
      });

      const result = await service.requestValidation(1);

      expect(result.statut).toBe('AWAITING_VALIDATION');
    });

    it('should throw BadRequestException if not IN_PROGRESS or ACCEPTED', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });

      await expect(service.requestValidation(1)).rejects.toThrow(BadRequestException);
    });

    it('should allow requestValidation from ACCEPTED status', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'ACCEPTED',
        machine: {}, createur: {}, accepteur: {},
        validateur: null, intervention: {}, escalades: [],
      });
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'AWAITING_VALIDATION',
      });

      const result = await service.requestValidation(1);
      expect(result.statut).toBe('AWAITING_VALIDATION');
    });
  });

  // ── acceptValidation() ────────────────────────────────

  describe('acceptValidation()', () => {
    it('should transition AWAITING_VALIDATION -> BEING_VALIDATED', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'AWAITING_VALIDATION',
        machine: {}, createur: {}, accepteur: {},
        validateur: null, intervention: null, escalades: [],
      });
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'BEING_VALIDATED', validateurId: 20,
      });

      const result = await service.acceptValidation(1, 20);

      expect(result.statut).toBe('BEING_VALIDATED');
      expect(prisma.alerte.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            statut: 'BEING_VALIDATED',
            validateurId: 20,
          }),
        }),
      );
    });

    it('should throw BadRequestException if not AWAITING_VALIDATION', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS',
        machine: {}, createur: {}, accepteur: {},
        validateur: null, intervention: null, escalades: [],
      });

      await expect(service.acceptValidation(1, 20)).rejects.toThrow(BadRequestException);
    });
  });

  // ── validate() ────────────────────────────────────────

  describe('validate()', () => {
    it('should transition BEING_VALIDATED -> CLOSED and set machine RUNNING', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'BEING_VALIDATED', machineId: 1,
        machine: { id: 1, nom: 'CNC-01', etat: 'IN_MAINTENANCE' },
        createur: {}, accepteur: {}, validateur: { id: 20 },
        intervention: null, escalades: [],
      });
      prisma.intervention.update.mockResolvedValue({});
      prisma.machine.update.mockResolvedValue({});
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'CLOSED',
      });

      const result = await service.validate(1);

      expect(result.statut).toBe('CLOSED');
      expect(prisma.machine.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { etat: 'RUNNING' },
      });
    });

    it('should throw BadRequestException if not BEING_VALIDATED', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS',
        machine: {}, createur: {}, accepteur: {},
        validateur: null, intervention: null, escalades: [],
      });

      await expect(service.validate(1)).rejects.toThrow(BadRequestException);
    });
  });

  // ── reject() ──────────────────────────────────────────

  describe('reject()', () => {
    it('should transition BEING_VALIDATED -> IN_PROGRESS and clear validateur', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'BEING_VALIDATED', machineId: 1,
        machine: {}, createur: {}, accepteur: {},
        validateur: {}, intervention: null, escalades: [],
      });
      prisma.alerte.update.mockResolvedValue({
        id: 1, statut: 'IN_PROGRESS', accepteurId: 5, validateurId: null,
      });

      const result = await service.reject(1, { motif: 'Not fixed properly' });

      expect(result.statut).toBe('IN_PROGRESS');
      expect(prisma.alerte.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({
          statut: 'IN_PROGRESS',
          validateurId: null,
          heureDemandeValidation: null,
          heureAcceptationQualite: null,
        }),
      });
    });

    it('should throw BadRequestException if not BEING_VALIDATED', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });

      await expect(
        service.reject(1, { motif: 'Bad' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ── Invalid state transitions (edge cases) ───────────

  describe('invalid state transitions', () => {
    it('should reject NEW -> IN_PROGRESS (skip state)', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });

      await expect(service.start(1, 10)).rejects.toThrow(BadRequestException);
    });
  });

  // ── remove() ──────────────────────────────────────────

  describe('remove()', () => {
    it('should delete alert and related records', async () => {
      prisma.alerte.findUnique.mockResolvedValue({
        id: 1, statut: 'NEW',
        machine: {}, createur: {}, accepteur: null,
        validateur: null, intervention: null, escalades: [],
      });
      prisma.intervention.deleteMany.mockResolvedValue({ count: 0 });
      prisma.escalade.deleteMany.mockResolvedValue({ count: 0 });
      prisma.alerte.delete.mockResolvedValue({});

      const result = await service.remove(1);

      expect(result.message).toContain('supprimée');
      expect(prisma.intervention.deleteMany).toHaveBeenCalled();
      expect(prisma.escalade.deleteMany).toHaveBeenCalled();
    });
  });

  // ── findAll() ─────────────────────────────────────────

  describe('findAll()', () => {
    it('should return all alerts', async () => {
      prisma.alerte.findMany.mockResolvedValue([
        { id: 1, statut: 'NEW' },
        { id: 2, statut: 'IN_PROGRESS' },
      ]);

      const result = await service.findAll();

      expect(result).toHaveLength(2);
    });

    it('should filter by statut', async () => {
      prisma.alerte.findMany.mockResolvedValue([{ id: 1, statut: 'NEW' }]);

      const result = await service.findAll('NEW' as any);

      expect(prisma.alerte.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ statut: 'NEW' }),
        }),
      );
      expect(result).toHaveLength(1);
    });
  });

  // ── getStats() ────────────────────────────────────────

  describe('getStats()', () => {
    it('should return pending and in-progress counts', async () => {
      prisma.alerte.count
        .mockResolvedValueOnce(5)  // totalPending
        .mockResolvedValueOnce(3); // inProgress

      const stats = await service.getStats();

      expect(stats).toEqual({ totalPending: 5, inProgress: 3 });
    });
  });
});
