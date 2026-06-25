import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { PrismaService } from '../../database/prisma.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

const TEST_SECRET = 'test-jwt-secret-for-integration-tests';

describe('AuthController (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let mockPrisma: { user: { findUnique: jest.Mock; create: jest.Mock } };

  beforeEach(async () => {
    mockPrisma = { user: { findUnique: jest.fn(), create: jest.fn() } };

    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_SECRET: TEST_SECRET, DATABASE_URL: 'postgresql://unused-in-tests' })],
        }),
        PassportModule,
        JwtModule.register({ secret: TEST_SECRET, signOptions: { expiresIn: '7d' } }),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        JwtStrategy,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    await app.init();

    jwtService = module.get(JwtService);
  });

  afterEach(() => app.close());

  // ── POST /register ────────────────────────────────────────────────────────

  describe('POST /api/v1/auth/register', () => {
    it('returns 201 with user (no passwordHash) on valid data', async () => {
      const created = {
        id: 'u1', email: 'ali@test.com', name: 'Ali Hassan',
        role: 'MEMBER', familyId: null, createdAt: new Date().toISOString(),
      };
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(created);

      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'ali@test.com', name: 'Ali Hassan', password: 'password123' })
        .expect(201);

      expect(res.body.email).toBe('ali@test.com');
      expect(res.body.id).toBe('u1');
      expect(res.body.passwordHash).toBeUndefined();
    });

    it('returns 400 on invalid email', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'not-an-email', name: 'Ali', password: 'password123' })
        .expect(400);
    });

    it('returns 400 on short password (< 8 chars)', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'ali@test.com', name: 'Ali', password: 'short' })
        .expect(400);
    });

    it('returns 409 on duplicate email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing' });

      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: 'ali@test.com', name: 'Ali Hassan', password: 'password123' })
        .expect(409);
    });
  });

  // ── POST /login ───────────────────────────────────────────────────────────

  describe('POST /api/v1/auth/login', () => {
    it('returns 200 with access_token on valid credentials', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null, passwordHash,
      });

      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'ali@test.com', password: 'password123' })
        .expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(typeof res.body.access_token).toBe('string');
    });

    it('returns 401 on wrong password', async () => {
      const passwordHash = await bcrypt.hash('correct', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null, passwordHash,
      });

      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'ali@test.com', password: 'wrong' })
        .expect(401);
    });
  });

  // ── GET /me ───────────────────────────────────────────────────────────────

  describe('GET /api/v1/auth/me', () => {
    it('returns 401 without a token', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .expect(401);
    });

    it('returns 200 with user data for a valid token', async () => {
      const user = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: null };
      // validateUser calls prisma.user.findUnique by id
      mockPrisma.user.findUnique.mockResolvedValue(user);

      const token = jwtService.sign({ sub: 'u1', email: 'ali@test.com', role: 'MEMBER', familyId: null });

      const res = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.email).toBe('ali@test.com');
      expect(res.body.id).toBe('u1');
      expect(res.body.passwordHash).toBeUndefined();
    });
  });
});
