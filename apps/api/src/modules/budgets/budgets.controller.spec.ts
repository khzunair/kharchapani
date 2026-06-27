import { BadRequestException, INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BudgetsController } from './budgets.controller';
import { BudgetsService } from './budgets.service';

const TEST_USER = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', familyId: 'f1' };

const mockService = { getMonthBudgets: jest.fn(), createOrUpdate: jest.fn() };

async function buildApp(authed = true): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers: [BudgetsController],
    providers: [{ provide: BudgetsService, useValue: mockService }],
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

describe('BudgetsController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();
    app = await buildApp();
  });

  afterEach(() => app.close());

  describe('GET /api/v1/budgets/:year/:month', () => {
    it('returns 200 with budget status list', async () => {
      const budgets = [{ category: { name: 'Grocery' }, monthlyLimit: 10000, actualSpent: 4500, remaining: 5500, percentUsed: 45 }];
      mockService.getMonthBudgets.mockResolvedValue(budgets);

      const res = await request(app.getHttpServer()).get('/api/v1/budgets/2024/6').expect(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].remaining).toBe(5500);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).get('/api/v1/budgets/2024/6').expect(401);
      await unauthApp.close();
    });

    it('returns 400 when no family', async () => {
      mockService.getMonthBudgets.mockRejectedValue(new BadRequestException('No family'));
      await request(app.getHttpServer()).get('/api/v1/budgets/2024/6').expect(400);
    });
  });

  describe('POST /api/v1/budgets', () => {
    it('returns 201 on valid budget goal', async () => {
      const goal = { id: 'bg1', categoryId: 'c1', monthlyLimit: 10000, month: 6, year: 2024, familyId: 'f1' };
      mockService.createOrUpdate.mockResolvedValue(goal);

      const res = await request(app.getHttpServer())
        .post('/api/v1/budgets')
        .send({ categoryId: 'c1', monthlyLimit: 10000, month: 6, year: 2024 })
        .expect(201);

      expect(res.body.monthlyLimit).toBe(10000);
    });

    it('returns 400 on invalid month', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/budgets')
        .send({ categoryId: 'c1', monthlyLimit: 10000, month: 13, year: 2024 })
        .expect(400);
    });

    it('returns 400 on missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/budgets')
        .send({ categoryId: 'c1' })
        .expect(400);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).post('/api/v1/budgets').send({}).expect(401);
      await unauthApp.close();
    });
  });
});
