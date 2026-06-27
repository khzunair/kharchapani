import { ConflictException, INestApplication, NotFoundException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FamiliesController } from './families.controller';
import { FamiliesService } from './families.service';

const TEST_USER = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', familyId: 'f1' };

const mockService = {
  create: jest.fn(),
  getMyFamily: jest.fn(),
  inviteMember: jest.fn(),
};

async function buildApp(guardReturns: boolean | (() => never) = true): Promise<INestApplication> {
  const canActivate = typeof guardReturns === 'function'
    ? guardReturns
    : (ctx: import('@nestjs/common').ExecutionContext) => {
        if (!guardReturns) throw new UnauthorizedException();
        ctx.switchToHttp().getRequest().user = TEST_USER;
        return true;
      };

  const module = await Test.createTestingModule({
    controllers: [FamiliesController],
    providers: [{ provide: FamiliesService, useValue: mockService }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({ canActivate })
    .compile();

  const app = module.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();
  return app;
}

describe('FamiliesController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();
    app = await buildApp();
  });

  afterEach(() => app.close());

  describe('POST /api/v1/families', () => {
    it('returns 201 with family on valid data', async () => {
      const family = { id: 'f1', name: 'Hassan Family', createdAt: new Date().toISOString() };
      mockService.create.mockResolvedValue(family);

      const res = await request(app.getHttpServer())
        .post('/api/v1/families')
        .send({ name: 'Hassan Family' })
        .expect(201);

      expect(res.body.id).toBe('f1');
    });

    it('returns 400 on short name', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/families')
        .send({ name: 'A' })
        .expect(400);
    });

    it('returns 409 when already in a family', async () => {
      mockService.create.mockRejectedValue(new ConflictException('Already in a family'));
      await request(app.getHttpServer())
        .post('/api/v1/families')
        .send({ name: 'Hassan Family' })
        .expect(409);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).post('/api/v1/families').send({ name: 'Test' }).expect(401);
      await unauthApp.close();
    });
  });

  describe('GET /api/v1/families/me', () => {
    it('returns 200 with family and members', async () => {
      const family = { id: 'f1', name: 'Hassan Family', users: [{ id: 'u1', email: 'ali@test.com' }] };
      mockService.getMyFamily.mockResolvedValue(family);

      const res = await request(app.getHttpServer()).get('/api/v1/families/me').expect(200);
      expect(res.body.id).toBe('f1');
      expect(res.body.users).toHaveLength(1);
    });

    it('returns 404 when not in a family', async () => {
      mockService.getMyFamily.mockRejectedValue(new NotFoundException('Not in a family'));
      await request(app.getHttpServer()).get('/api/v1/families/me').expect(404);
    });
  });

  describe('POST /api/v1/families/invite', () => {
    it('returns 201 on successful invite', async () => {
      const invited = { id: 'u2', email: 'sara@test.com', name: 'Sara', role: 'MEMBER', familyId: 'f1' };
      mockService.inviteMember.mockResolvedValue(invited);

      const res = await request(app.getHttpServer())
        .post('/api/v1/families/invite')
        .send({ email: 'sara@test.com' })
        .expect(201);

      expect(res.body.role).toBe('MEMBER');
    });

    it('returns 400 on invalid email', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/families/invite')
        .send({ email: 'not-an-email' })
        .expect(400);
    });
  });
});
