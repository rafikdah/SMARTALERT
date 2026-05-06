import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createTestApp,
  seedUser,
  loginAs,
  cleanDatabase,
} from './helpers/app.helper';

describe('Authentication (E2E)', () => {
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

  // ── AUTH-01: Valid login ───────────────────────────────

  it('POST /auth/login - valid credentials returns token', async () => {
    const user = await seedUser(prisma, 'PLANT_MANAGER');

    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ matricule: user.matricule, password: 'password123' })
      .expect(201);

    expect(res.body).toHaveProperty('access_token');
    expect(res.body.user.role).toBe('PLANT_MANAGER');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  // ── AUTH-02: Unknown matricule ────────────────────────

  it('POST /auth/login - unknown matricule returns 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ matricule: 'NONEXISTENT', password: 'password123' })
      .expect(401);
  });

  // ── AUTH-03: Wrong password ───────────────────────────

  it('POST /auth/login - wrong password returns 401', async () => {
    const user = await seedUser(prisma, 'OPERATOR');

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ matricule: user.matricule, password: 'wrongpassword' })
      .expect(401);
  });

  // ── AUTH-04: No token ─────────────────────────────────

  it('GET /alerts - requires authentication (401)', async () => {
    await request(app.getHttpServer())
      .get('/alerts')
      .expect(401);
  });

  // ── AUTH-06: Tampered token ───────────────────────────

  it('GET /alerts - tampered token returns 401', async () => {
    await request(app.getHttpServer())
      .get('/alerts')
      .set('Authorization', 'Bearer invalid.token.here')
      .expect(401);
  });
});
