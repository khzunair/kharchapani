import { INestApplication, NotFoundException, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BillsController } from './bills.controller';
import { BillsService } from './bills.service';

const TEST_USER = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', familyId: 'f1' };

const mockService = { list: jest.fn(), create: jest.fn(), markPaid: jest.fn(), remove: jest.fn() };

async function buildApp(authed = true): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers: [BillsController],
    providers: [{ provide: BillsService, useValue: mockService }],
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

describe('BillsController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();
    app = await buildApp();
  });

  afterEach(() => app.close());

  describe('GET /api/v1/bills', () => {
    it('returns 200 with bill list', async () => {
      mockService.list.mockResolvedValue([{ id: 'b1', name: 'Electricity', daysUntilDue: 5 }]);
      const res = await request(app.getHttpServer()).get('/api/v1/bills').expect(200);
      expect(res.body[0]).toHaveProperty('daysUntilDue');
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).get('/api/v1/bills').expect(401);
      await unauthApp.close();
    });
  });

  describe('POST /api/v1/bills', () => {
    it('returns 201 on valid bill', async () => {
      const bill = { id: 'b1', name: 'Internet', dueDay: 10, familyId: 'f1' };
      mockService.create.mockResolvedValue(bill);

      const res = await request(app.getHttpServer())
        .post('/api/v1/bills')
        .send({ name: 'Internet', dueDay: 10 })
        .expect(201);

      expect(res.body.id).toBe('b1');
    });

    it('returns 400 on invalid dueDay', async () => {
      await request(app.getHttpServer()).post('/api/v1/bills').send({ name: 'Internet', dueDay: 32 }).expect(400);
    });

    it('returns 400 on missing name', async () => {
      await request(app.getHttpServer()).post('/api/v1/bills').send({ dueDay: 10 }).expect(400);
    });
  });

  describe('PATCH /api/v1/bills/:id/pay', () => {
    it('returns 200 with updated bill', async () => {
      const paid = { id: 'b1', lastPaidDate: new Date().toISOString() };
      mockService.markPaid.mockResolvedValue(paid);

      const res = await request(app.getHttpServer()).patch('/api/v1/bills/b1/pay').expect(200);
      expect(res.body.lastPaidDate).toBeDefined();
    });

    it('returns 404 for unknown bill', async () => {
      mockService.markPaid.mockRejectedValue(new NotFoundException('Bill not found'));
      await request(app.getHttpServer()).patch('/api/v1/bills/ghost/pay').expect(404);
    });
  });

  describe('DELETE /api/v1/bills/:id', () => {
    it('returns 204 on successful delete', async () => {
      mockService.remove.mockResolvedValue(undefined);
      await request(app.getHttpServer()).delete('/api/v1/bills/b1').expect(204);
    });
  });
});
