import { Test, TestingModule } from '@nestjs/testing';
import { EscalationService } from './escalation.service';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from '../test/mocks/prisma.mock';

describe('EscalationService', () => {
  let service: EscalationService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EscalationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<EscalationService>(EscalationService);
  });

  describe('checkEscalades()', () => {
    it('should create TEAM_LEADER_ALERTE escalade when NEW alert > 3 min old', async () => {
      const staleAlert = {
        id: 1, statut: 'NEW',
        horodatageCreation: new Date(Date.now() - 5 * 60 * 1000),
      };

      // findMany calls in order: NEW>3min, IN_PROGRESS>20min, IN_PROGRESS>1h, IN_PROGRESS>24h
      prisma.alerte.findMany
        .mockResolvedValueOnce([staleAlert])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      prisma.escalade.findUnique.mockResolvedValue(null); // not yet notified
      prisma.escalade.create.mockResolvedValue({});

      await service.checkEscalades();

      expect(prisma.escalade.create).toHaveBeenCalledWith({
        data: {
          alerteId: 1,
          niveau: 'TEAM_LEADER_ALERTE',
        },
      });
    });

    it('should NOT duplicate escalation if already notified', async () => {
      const staleAlert = {
        id: 1, statut: 'NEW',
        horodatageCreation: new Date(Date.now() - 5 * 60 * 1000),
      };

      prisma.alerte.findMany
        .mockResolvedValueOnce([staleAlert])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      prisma.escalade.findUnique.mockResolvedValue({ id: 5 }); // already exists

      await service.checkEscalades();

      expect(prisma.escalade.create).not.toHaveBeenCalled();
    });

    it('should notify MAINTENANCE_MGR when IN_PROGRESS > 20 min', async () => {
      const oldAlert = {
        id: 2, statut: 'IN_PROGRESS',
        heureDebutIntervention: new Date(Date.now() - 25 * 60 * 1000),
      };

      prisma.alerte.findMany
        .mockResolvedValueOnce([])   // NEW > 3min
        .mockResolvedValueOnce([oldAlert]) // IN_PROGRESS > 20min
        .mockResolvedValueOnce([])   // > 1h
        .mockResolvedValueOnce([]);  // > 24h

      prisma.escalade.findUnique.mockResolvedValue(null);
      prisma.escalade.create.mockResolvedValue({});

      await service.checkEscalades();

      expect(prisma.escalade.create).toHaveBeenCalledWith({
        data: {
          alerteId: 2,
          niveau: 'MAINTENANCE_MGR_ALERTE',
        },
      });
    });

    it('should set escalation to LATE after 1h in progress', async () => {
      const oldAlert = {
        id: 3, statut: 'IN_PROGRESS',
        niveauEscalade: 'NORMAL',
        heureDebutIntervention: new Date(Date.now() - 2 * 60 * 60 * 1000),
      };

      prisma.alerte.findMany
        .mockResolvedValueOnce([])        // NEW > 3min
        .mockResolvedValueOnce([])        // IN_PROGRESS > 20min
        .mockResolvedValueOnce([oldAlert]) // IN_PROGRESS > 1h
        .mockResolvedValueOnce([]);       // > 24h

      prisma.alerte.update.mockResolvedValue({});
      prisma.escalade.upsert.mockResolvedValue({});

      await service.checkEscalades();

      expect(prisma.alerte.update).toHaveBeenCalledWith({
        where: { id: 3 },
        data: { niveauEscalade: 'LATE' },
      });
    });

    it('should escalate to CRITICAL after 24h in progress', async () => {
      const oldAlert = {
        id: 4, statut: 'IN_PROGRESS',
        niveauEscalade: 'LATE',
        heureDebutIntervention: new Date(Date.now() - 25 * 60 * 60 * 1000),
      };

      prisma.alerte.findMany
        .mockResolvedValueOnce([])        // NEW > 3min
        .mockResolvedValueOnce([])        // IN_PROGRESS > 20min
        .mockResolvedValueOnce([])        // IN_PROGRESS > 1h
        .mockResolvedValueOnce([oldAlert]); // IN_PROGRESS > 24h

      prisma.alerte.update.mockResolvedValue({});
      prisma.escalade.upsert.mockResolvedValue({});

      await service.checkEscalades();

      expect(prisma.alerte.update).toHaveBeenCalledWith({
        where: { id: 4 },
        data: { niveauEscalade: 'CRITICAL' },
      });
    });

    it('should not escalate if no stale alerts found', async () => {
      prisma.alerte.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      await service.checkEscalades();

      expect(prisma.escalade.create).not.toHaveBeenCalled();
      expect(prisma.escalade.upsert).not.toHaveBeenCalled();
      expect(prisma.alerte.update).not.toHaveBeenCalled();
    });
  });
});
