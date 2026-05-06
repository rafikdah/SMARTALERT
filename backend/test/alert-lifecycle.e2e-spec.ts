import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createTestApp,
  seedUser,
  loginAs,
  cleanDatabase,
} from './helpers/app.helper';

describe('Alert Lifecycle (E2E)', () => {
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

  // ── Helper: seed all roles and a machine ──────────────

  async function seedFullScenario() {
    const operator = await seedUser(prisma, 'OPERATOR');
    const tech = await seedUser(prisma, 'MAINTENANCE_TECH', {
      departementId: operator.departementId,
      shiftId: operator.shiftId,
    });
    const quality = await seedUser(prisma, 'QUALITY_TECH', {
      departementId: operator.departementId,
      shiftId: operator.shiftId,
    });
    const machine = await prisma.machine.create({
      data: { nom: 'CNC-E2E', departementId: operator.departementId },
    });

    const operatorToken = await loginAs(app, operator.matricule);
    const techToken = await loginAs(app, tech.matricule);
    const qualityToken = await loginAs(app, quality.matricule);

    return { operator, tech, quality, machine, operatorToken, techToken, qualityToken };
  }

  // ── ALR-06: Full lifecycle NEW -> CLOSED ──────────────

  it('should complete full lifecycle NEW -> CLOSED', async () => {
    const { machine, operatorToken, techToken, qualityToken } =
      await seedFullScenario();

    // 1. Operator creates alert
    const createRes = await request(app.getHttpServer())
      .post('/alerts')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({ machineId: machine.id, description: 'Hydraulic leak' })
      .expect(201);

    const alertId = createRes.body.id;
    expect(createRes.body.statut).toBe('NEW');

    // 2. Machine should be IN_MAINTENANCE
    const machineRes = await request(app.getHttpServer())
      .get(`/machines/${machine.id}`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(200);
    expect(machineRes.body.etat).toBe('IN_MAINTENANCE');

    // 3. Tech accepts
    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/accept`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    // 4. Tech starts intervention
    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/start`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    // 5. Tech fills intervention details
    await request(app.getHttpServer())
      .put(`/alerts/${alertId}/details`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({
        descriptionPanne: 'Hydraulic seal broken',
        causeRacine: 'Wear and tear',
        solution: 'Replaced seal',
        piecesUtilisees: 'Seal kit v2',
      })
      .expect(200);

    // 6. Tech requests validation
    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/request-validation`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    // 7. Quality accepts validation
    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/accept-validation`)
      .set('Authorization', `Bearer ${qualityToken}`)
      .expect(201);

    // 8. Quality validates -> CLOSED
    const closeRes = await request(app.getHttpServer())
      .post(`/alerts/${alertId}/validate`)
      .set('Authorization', `Bearer ${qualityToken}`)
      .expect(201);
    expect(closeRes.body.statut).toBe('CLOSED');

    // 9. Machine should be RUNNING again
    const finalMachine = await prisma.machine.findUnique({
      where: { id: machine.id },
    });
    expect(finalMachine!.etat).toBe('RUNNING');
  });

  // ── ALR-07: Quality rejects -> back to IN_PROGRESS ───────

  it('should allow quality to reject and return to IN_PROGRESS', async () => {
    const { machine, operatorToken, techToken, qualityToken } =
      await seedFullScenario();

    // Create -> Accept -> Start -> Request Validation -> Accept Validation
    const createRes = await request(app.getHttpServer())
      .post('/alerts')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({ machineId: machine.id, description: 'Vibration issue' })
      .expect(201);

    const alertId = createRes.body.id;

    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/accept`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/start`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/request-validation`)
      .set('Authorization', `Bearer ${techToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/alerts/${alertId}/accept-validation`)
      .set('Authorization', `Bearer ${qualityToken}`)
      .expect(201);

    // Quality rejects -> returns to ACCEPTED
    const rejectRes = await request(app.getHttpServer())
      .post(`/alerts/${alertId}/reject`)
      .set('Authorization', `Bearer ${qualityToken}`)
      .send({ motif: 'Not properly fixed' })
      .expect(201);

    expect(rejectRes.body.statut).toBe('IN_PROGRESS');
    expect(rejectRes.body.validateurId).toBeNull();
  });
});
