import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import request from 'supertest';
import * as bcrypt from 'bcrypt';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.init();
  return app;
}

export async function seedDepartementAndShift(prisma: PrismaService) {
  const dept = await prisma.departement.create({
    data: { nom: `Dept-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
  });
  const shift = await prisma.shift.create({
    data: {
      nom: `Shift-${Date.now()}`,
      heureDebut: new Date('2024-01-01T06:00:00'),
      heureFin: new Date('2024-01-01T14:00:00'),
    },
  });
  return { dept, shift };
}

export async function seedUser(
  prisma: PrismaService,
  role: string,
  overrides?: { departementId?: number; shiftId?: number },
) {
  const { dept, shift } = overrides?.departementId && overrides?.shiftId
    ? { dept: { id: overrides.departementId }, shift: { id: overrides.shiftId } }
    : await seedDepartementAndShift(prisma);

  const ts = Date.now();
  return prisma.user.create({
    data: {
      nom: 'Test',
      prenom: role,
      email: `${role.toLowerCase()}-${ts}-${Math.random().toString(36).slice(2, 6)}@test.com`,
      matricule: `MAT-${ts}-${Math.random().toString(36).slice(2, 6)}`,
      passwordHash: await bcrypt.hash('password123', 10),
      role: role as any,
      departementId: dept.id,
      shiftId: shift.id,
    },
  });
}

export async function loginAs(app: INestApplication, matricule: string): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ matricule, password: 'password123' })
    .expect(201);
  return res.body.access_token;
}

export async function cleanDatabase(prisma: PrismaService) {
  await prisma.escalade.deleteMany();
  await prisma.intervention.deleteMany();
  await prisma.alerte.deleteMany();
  await prisma.machine.deleteMany();
  await prisma.user.deleteMany();
  await prisma.shift.deleteMany();
  await prisma.departement.deleteMany();
}
