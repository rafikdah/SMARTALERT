import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { createPrismaMock, MockPrismaService } from '../test/mocks/prisma.mock';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: MockPrismaService;
  let jwtService: { sign: jest.Mock };

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwtService = { sign: jest.fn().mockReturnValue('mocked.jwt.token') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login()', () => {
    it('should return JWT token and user info on valid credentials', async () => {
      const hashed = await bcrypt.hash('secret123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 1, matricule: 'OP001', passwordHash: hashed,
        nom: 'Ali', prenom: 'Ben', role: 'OPERATOR',
        departementId: 1, shiftId: 1,
      });

      const result = await service.login('OP001', 'secret123');

      expect(result.access_token).toBe('mocked.jwt.token');
      expect(result.user.role).toBe('OPERATOR');
      expect(result.user.id).toBe(1);
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 1, matricule: 'OP001', role: 'OPERATOR',
      });
    });

    it('should throw UnauthorizedException for unknown matricule', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login('UNKNOWN', 'pass'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      const hashed = await bcrypt.hash('correct', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 1, matricule: 'OP001', passwordHash: hashed,
        nom: 'Ali', prenom: 'Ben', role: 'OPERATOR',
        departementId: 1, shiftId: 1,
      });

      await expect(
        service.login('OP001', 'wrong'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should include departementId and shiftId in user response', async () => {
      const hashed = await bcrypt.hash('pass123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 2, matricule: 'TL001', passwordHash: hashed,
        nom: 'Chef', prenom: 'Equipe', role: 'TEAM_LEADER',
        departementId: 3, shiftId: 2,
      });

      const result = await service.login('TL001', 'pass123');

      expect(result.user.departementId).toBe(3);
      expect(result.user.shiftId).toBe(2);
    });
  });
});
