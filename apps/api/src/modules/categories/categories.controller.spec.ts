import { BadRequestException, INestApplication, UnauthorizedException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

const TEST_USER = { id: 'u1', email: 'ali@test.com', name: 'Ali', role: 'ADMIN', familyId: 'f1' };

const mockService = { list: jest.fn(), create: jest.fn() };

async function buildApp(authed = true): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers: [CategoriesController],
    providers: [{ provide: CategoriesService, useValue: mockService }],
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

describe('CategoriesController (integration)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.clearAllMocks();
    app = await buildApp();
  });

  afterEach(() => app.close());

  describe('GET /api/v1/categories', () => {
    it('returns 200 with category list', async () => {
      const cats = [{ id: 'c1', name: 'Grocery', familyId: null }, { id: 'c2', name: 'Custom', familyId: 'f1' }];
      mockService.list.mockResolvedValue(cats);

      const res = await request(app.getHttpServer()).get('/api/v1/categories').expect(200);
      expect(res.body).toHaveLength(2);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).get('/api/v1/categories').expect(401);
      await unauthApp.close();
    });
  });

  describe('POST /api/v1/categories', () => {
    it('returns 201 on valid category', async () => {
      const cat = { id: 'c3', name: 'Utilities', nameUrdu: 'یوٹیلیٹیز', icon: '💡', color: '#4CAF50', familyId: 'f1' };
      mockService.create.mockResolvedValue(cat);

      const res = await request(app.getHttpServer())
        .post('/api/v1/categories')
        .send({ name: 'Utilities', nameUrdu: 'یوٹیلیٹیز', icon: '💡', color: '#4CAF50' })
        .expect(201);

      expect(res.body.familyId).toBe('f1');
    });

    it('returns 400 on missing fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .send({ name: 'Utilities' })
        .expect(400);
    });

    it('returns 400 when user has no family', async () => {
      mockService.create.mockRejectedValue(new BadRequestException('No family'));
      await request(app.getHttpServer())
        .post('/api/v1/categories')
        .send({ name: 'Utilities', nameUrdu: 'یوٹیلیٹیز', icon: '💡', color: '#4CAF50' })
        .expect(400);
    });

    it('returns 401 without token', async () => {
      const unauthApp = await buildApp(false);
      await request(unauthApp.getHttpServer()).post('/api/v1/categories').send({}).expect(401);
      await unauthApp.close();
    });
  });
});
