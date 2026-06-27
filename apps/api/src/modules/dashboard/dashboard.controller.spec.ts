import { BadRequestException, INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

const TEST_USER = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', familyId: 'f1' };

const mockService = { getSummary: jest.fn() };

async function buildApp(authed = true): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers: [DashboardController],
    providers: [{ provide: DashboardService, useValue: mockService }],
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

describe('DashboardController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();
    app = await buildApp();
  });

  afterEach(() => app.close());

  describe('GET /api/v1/dashboard/summary', () => {
    it('returns 200 with full summary shape', async () => {
      const summary = {
        totalSpentThisMonth: 45000,
        categoryBreakdown: [{ category: { name: 'Grocery' }, amount: 15000, percentage: 33.3 }],
        topExpenses: [{ id: 'e1', amount: 5000, description: 'Big purchase' }],
        budgetStatus: [{ category: { name: 'Grocery' }, limit: 20000, spent: 15000, remaining: 5000 }],
        upcomingBills: [{ id: 'b1', name: 'Electricity', daysUntilDue: 3 }],
      };
      mockService.getSummary.mockResolvedValue(summary);

      const res = await request(app.getHttpServer()).get('/api/v1/dashboard/summary').expect(200);
      expect(res.body.totalSpentThisMonth).toBe(45000);
      expect(res.body.categoryBreakdown).toHaveLength(1);
      expect(res.body.topExpenses).toHaveLength(1);
      expect(res.body.budgetStatus).toHaveLength(1);
      expect(res.body.upcomingBills).toHaveLength(1);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).get('/api/v1/dashboard/summary').expect(401);
      await unauthApp.close();
    });

    it('returns 400 when user has no family', async () => {
      mockService.getSummary.mockRejectedValue(new BadRequestException('No family'));
      await request(app.getHttpServer()).get('/api/v1/dashboard/summary').expect(400);
    });
  });
});
