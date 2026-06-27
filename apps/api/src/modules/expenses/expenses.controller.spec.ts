import {
  ForbiddenException,
  INestApplication,
  NotFoundException,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExpensesController } from './expenses.controller';
import { ExpensesService } from './expenses.service';

const TEST_USER = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'MEMBER', familyId: 'f1' };

const mockService = {
  create: jest.fn(),
  list: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

async function buildApp(authed = true): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers: [ExpensesController],
    providers: [{ provide: ExpensesService, useValue: mockService }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({
      canActivate: (ctx: import('@nestjs/common').ExecutionContext) => {
        if (!authed) throw new UnauthorizedException();
        ctx.switchToHttp().getRequest().user = TEST_USER;
        return true;
      },
    })
    .compile();

  const app = module.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();
  return app;
}

describe('ExpensesController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();
    app = await buildApp();
  });

  afterEach(() => app.close());

  describe('POST /api/v1/expenses', () => {
    it('returns 201 on valid expense', async () => {
      const expense = { id: 'e1', amount: 1500, description: 'Groceries', userId: 'u1', familyId: 'f1' };
      mockService.create.mockResolvedValue(expense);

      const res = await request(app.getHttpServer())
        .post('/api/v1/expenses')
        .send({ amount: 1500, description: 'Groceries' })
        .expect(201);

      expect(res.body.id).toBe('e1');
    });

    it('returns 400 on missing required fields', async () => {
      await request(app.getHttpServer()).post('/api/v1/expenses').send({ description: 'No amount' }).expect(400);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).post('/api/v1/expenses').send({}).expect(401);
      await unauthApp.close();
    });
  });

  describe('GET /api/v1/expenses', () => {
    it('returns 200 with paginated list', async () => {
      mockService.list.mockResolvedValue({ data: [{ id: 'e1' }], total: 1, page: 1, limit: 20 });

      const res = await request(app.getHttpServer()).get('/api/v1/expenses').expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.total).toBe(1);
    });

    it('accepts filter query params', async () => {
      mockService.list.mockResolvedValue({ data: [], total: 0, page: 1, limit: 20 });
      await request(app.getHttpServer())
        .get('/api/v1/expenses?categoryId=c1&page=2&limit=10')
        .expect(200);

      expect(mockService.list).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'c1', page: 2, limit: 10 }),
        'f1',
      );
    });
  });

  describe('GET /api/v1/expenses/:id', () => {
    it('returns 200 with expense', async () => {
      mockService.findOne.mockResolvedValue({ id: 'e1', amount: 1500 });
      const res = await request(app.getHttpServer()).get('/api/v1/expenses/e1').expect(200);
      expect(res.body.id).toBe('e1');
    });

    it('returns 404 for unknown expense', async () => {
      mockService.findOne.mockRejectedValue(new NotFoundException('Not found'));
      await request(app.getHttpServer()).get('/api/v1/expenses/ghost').expect(404);
    });
  });

  describe('PATCH /api/v1/expenses/:id', () => {
    it('returns 200 on successful update', async () => {
      mockService.update.mockResolvedValue({ id: 'e1', amount: 2000 });
      const res = await request(app.getHttpServer())
        .patch('/api/v1/expenses/e1')
        .send({ amount: 2000 })
        .expect(200);
      expect(res.body.amount).toBe(2000);
    });

    it('returns 403 when not owner', async () => {
      mockService.update.mockRejectedValue(new ForbiddenException('Not owner'));
      await request(app.getHttpServer()).patch('/api/v1/expenses/e1').send({ amount: 2000 }).expect(403);
    });
  });

  describe('DELETE /api/v1/expenses/:id', () => {
    it('returns 204 on successful delete', async () => {
      mockService.remove.mockResolvedValue(undefined);
      await request(app.getHttpServer()).delete('/api/v1/expenses/e1').expect(204);
    });

    it('returns 403 when not owner', async () => {
      mockService.remove.mockRejectedValue(new ForbiddenException('Not owner'));
      await request(app.getHttpServer()).delete('/api/v1/expenses/e1').expect(403);
    });
  });
});
