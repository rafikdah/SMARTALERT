import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createTestApp,
  seedUser,
  loginAs,
  cleanDatabase,
} from './helpers/app.helper';

describe('Role-Based Access Control (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterEach(async () => {
    await cleanDatabase(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  // ── RBAC-01: Operator can create alert ────────────────

  it('should allow OPERATOR to create alerts (201)', async () => {
    const operator = await seedUser(prisma, 'OPERATOR');
    const token = await loginAs(app, operator.matricule);
    const machine = await prisma.machine.create({
      data: { nom: 'M1', departementId: operator.departementId },
    });

    await request(app.getHttpServer())
      .post('/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({ machineId: machine.id, description: 'Test alert' })
      .expect(201);
  });

  // ── RBAC-02: MAINTENANCE_TECH cannot create alert ─────

  it('should deny MAINTENANCE_TECH from creating alerts (403)', async () => {
    const tech = await seedUser(prisma, 'MAINTENANCE_TECH');
    const token = await loginAs(app, tech.matricule);
    const machine = await prisma.machine.create({
      data: { nom: 'M2', departementId: tech.departementId },
    });

    await request(app.getHttpServer())
      .post('/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({ machineId: machine.id, description: 'Should fail' })
      .expect(403);
  });

  // ── RBAC-04: Operator cannot accept alert ─────────────

  it('should deny OPERATOR from accepting alerts (403)', async () => {
    const operator = await seedUser(prisma, 'OPERATOR');
    const opToken = await loginAs(app, operator.matricule);
    const machine = await prisma.machine.create({
      data: { nom: 'M3', departementId: operator.departementId },
    });

    const createRes = await request(app.getHttpServer())
      .post('/alerts')
      .set('Authorization', `Bearer ${opToken}`)
      .send({ machineId: machine.id, description: 'Test' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/alerts/${createRes.body.id}/accept`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(403);
  });

  // ── RBAC-06: MAINTENANCE_TECH cannot validate ─────────

  it('should deny MAINTENANCE_TECH from validating alerts (403)', async () => {
    const operator = await seedUser(prisma, 'OPERATOR');
    const tech = await seedUser(prisma, 'MAINTENANCE_TECH', {
      departementId: operator.departementId,
      shiftId: operator.shiftId,
    });
    const opToken = await loginAs(app, operator.matricule);
    const techToken = await loginAs(app, tech.matricule);
    const machine = await prisma.machine.create({
      data: { nom: 'M4', departementId: operator.departementId },
    });

    const createRes = await request(app.getHttpServer())
      .post('/alerts')
      .set('Authorization', `Bearer ${opToken}`)
      .send({ machineId: machine.id, description: 'Test' })
      .expect(201);

    // Tech accepts and starts
    await request(app.getHttpServer())
      .post(`/alerts/${createRes.body.id}/accept`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/alerts/${createRes.body.id}/start`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/alerts/${createRes.body.id}/request-validation`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    // MAINTENANCE_TECH tries to validate - should be denied
    await request(app.getHttpServer())
      .post(`/alerts/${createRes.body.id}/validate`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(403);
  });

  // ── RBAC-07: PLANT_MANAGER can create managers ────────

  it('should allow PLANT_MANAGER to create users (201)', async () => {
    const manager = await seedUser(prisma, 'PLANT_MANAGER');
    const token = await loginAs(app, manager.matricule);

    const ts = Date.now();
    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nom: 'New', prenom: 'Manager', email: `mgr-${ts}@test.com`,
        matricule: `MGR-${ts}`, password: 'pass123456',
        role: 'PRODUCTION_MANAGER',
        departementId: manager.departementId, shiftId: manager.shiftId,
      })
      .expect(201);
  });

  // ── RBAC-08: TEAM_LEADER cannot create Manager ───────

  it('should deny TEAM_LEADER from creating managers (403)', async () => {
    const leader = await seedUser(prisma, 'TEAM_LEADER');
    const token = await loginAs(app, leader.matricule);

    const ts = Date.now();
    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nom: 'Bad', prenom: 'Request', email: `bad-${ts}@test.com`,
        matricule: `BAD-${ts}`, password: 'pass123456',
        role: 'PRODUCTION_MANAGER',
        departementId: leader.departementId, shiftId: leader.shiftId,
      })
      .expect(403);
  });
});
