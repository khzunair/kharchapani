# KharchaPani — Project Context

## What This Is

AI-powered household finance tracker for Pakistani families. Tracks expenses, bills, budgets, and generates AI insights. Supports English + Urdu category names. Built as a pnpm monorepo.

## Monorepo Structure

```
kharchapani/
├── apps/
│   ├── api/          # NestJS 11 REST API (port 3000)
│   ├── web/          # Next.js 14 dashboard (port 3000 dev)
│   └── mobile/       # Placeholder — React Native (future)
├── packages/
│   ├── shared-types/ # TypeScript interfaces (User, Family, Expense, etc.)
│   ├── config/       # Shared tsconfig.base.json
│   └── validators/   # Shared validation schemas (empty, fill as needed)
├── docker-compose.yml
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

## Tech Stack

| Layer | Tech | Version |
|---|---|---|
| API framework | NestJS | 11 |
| ORM | Prisma | 7 (prisma-client-js generator) |
| Database | PostgreSQL | 16 |
| Search | MeiliSearch | latest |
| AI | Anthropic Claude | (via ANTHROPIC_API_KEY) |
| Payments | Stripe | (via STRIPE_SECRET_KEY) |
| File storage | Cloudinary | (via CLOUDINARY_URL) |
| Web | Next.js | 14 (App Router) |
| Styling | Tailwind CSS | 3 |
| Monorepo | Turborepo + pnpm workspaces | — |
| Logger | Winston (via nest-winston) | — |
| API Docs | Swagger (@nestjs/swagger) | — |
| Validation | class-validator + class-transformer | — |
| Auth | @nestjs/jwt + @nestjs/passport + passport-jwt + bcrypt | — |
| DB adapter | @prisma/adapter-pg + pg | — |

## API Structure

```
apps/api/src/
├── main.ts               # Bootstrap: Winston logger, Swagger, ValidationPipe, CORS
├── app.module.ts         # Root: ConfigModule (global), WinstonModule, DatabaseModule, AuthModule
├── app.controller.ts     # GET /api/v1/health → { status, timestamp }
├── database/
│   ├── prisma.service.ts # PrismaClient + pg.Pool + PrismaPg adapter (OnModuleInit/Destroy)
│   └── database.module.ts# @Global() — exports PrismaService everywhere
└── modules/
    ├── auth/             # JWT auth (complete)
    │   ├── auth.service.ts      # register, login, validateUser
    │   ├── auth.controller.ts   # POST /register, POST /login, GET /me
    │   ├── auth.module.ts
    │   ├── dto/                 # RegisterDto, LoginDto
    │   ├── strategies/          # JwtStrategy — validates Bearer token via validateUser
    │   ├── guards/              # JwtAuthGuard
    │   └── decorators/          # @CurrentUser() — extracts user from request
    ├── expenses/         # Expense CRUD (stub)
    ├── families/         # Family management (stub)
    ├── categories/       # Category CRUD (stub)
    ├── bills/            # Bill reminders (stub)
    ├── budgets/          # Budget goals (stub)
    ├── ai/               # Claude AI insights (stub)
    ├── stripe/           # Stripe subscriptions (stub)
    ├── search/           # MeiliSearch integration (stub)
    └── reports/          # Expense reports (stub)
```

## Prisma Schema Models

- **User** — id, email, name, passwordHash, role (ADMIN/MEMBER), familyId
- **Family** — id, name
- **Expense** — amount, description, vendor, categoryId, userId, familyId, receiptUrl, date, isRecurring, aiCategorized
- **Category** — name, nameUrdu, icon, color, familyId (null = global default)
- **Bill** — name, amountEstimate, dueDay, reminderDays, isActive, lastPaidDate
- **BudgetGoal** — monthlyLimit, month, year, categoryId, familyId
- **Subscription** — stripeCustomerId, stripePriceId, status, planType (FREE/FAMILY)
- **AiInsight** — familyId, month, year, insights (JSON)

## Key Technical Decisions

| Decision | Reason |
|---|---|
| CommonJS module system for API | NestJS decorators + reflect-metadata are most stable with CJS |
| Standard `prisma-client-js` generator | More compatible than the experimental `prisma-client` generator |
| `prisma.config.ts` + `defineConfig` | Prisma 7 removed `url` from schema datasource (P1012). CLI config lives in `prisma.config.ts`. |
| `@prisma/adapter-pg` + `pg.Pool` | Prisma 7 requires a driver adapter for direct DB connections at runtime. Pool is created in PrismaService constructor, closed in onModuleDestroy. |
| `tsconfig.build.json` excludes `prisma/` and `prisma.config.ts` | Prevents seed/config from being compiled by `nest build` |
| `@Global()` on DatabaseModule | PrismaService available everywhere without re-importing |
| JWT payload: `{ sub, email, role, familyId }` | Role included so guards can check it without a DB call |
| JWT expiry: 7 days | Simple for household app; refresh tokens deferred |
| `validateUser` on AuthService | JwtStrategy calls it on every authenticated request to verify the user still exists |
| `import request from 'supertest'` | `@types/supertest` v7 removed namespace export — must use default import |
| Winston logger via `new Logger(Name)` | `app.useLogger(winston)` in main.ts makes NestJS's Logger use Winston globally; no need to inject directly |

## Environment Variables (apps/api/.env)

```
DATABASE_URL=postgresql://kharchapani:password@localhost:5432/kharchapani
JWT_SECRET=...
STRIPE_SECRET_KEY=sk_test_...
ANTHROPIC_API_KEY=sk-ant-...
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=masterKey123
CLOUDINARY_URL=cloudinary://...
PORT=3000
```

## Docker Services

| Service | Port | Credentials |
|---|---|---|
| api | 3001 (host) → 3000 (container) | — |
| postgres | 5432 | user: kharchapani / pass: password / db: kharchapani |
| meilisearch | 7700 | master key: masterKey123 |

## Seed Data — Default Categories

13 global categories (familyId = null):
Electricity/بجلی, Gas/گیس, Internet/انٹرنیٹ, Phone/فون, Grocery/گروسری, Transport/سواری, Rent/کرایہ, School Fees/فیس, Medical/طبی, Food & Dining/کھانا, Shopping/خریداری, Recharge/ریچارج, Other/دیگر

## API Endpoints (implemented)

- `GET /api/v1/health` — health check, returns `{ status: "ok", timestamp }`
- `POST /api/v1/auth/register` — register new user, returns user object (no passwordHash)
- `POST /api/v1/auth/login` — login, returns `{ access_token }`
- `GET /api/v1/auth/me` — protected (JwtAuthGuard), returns current user
- Swagger docs at `GET /api/docs`

## Auth Flow

1. Client sends `POST /auth/register` or `POST /auth/login`
2. Login returns `{ access_token }` (JWT signed with JWT_SECRET, 7-day expiry)
3. Client sends `Authorization: Bearer <token>` on protected routes
4. `JwtAuthGuard` → `JwtStrategy.validate()` → `authService.validateUser()` → DB lookup by user id
5. `@CurrentUser()` decorator extracts `{ id, email, name, role, familyId }` from `req.user`

## Test Coverage

- `src/app.controller.spec.ts` — health endpoint
- `src/modules/auth/auth.service.spec.ts` — 9 unit tests (register, login, validateUser)
- `src/modules/auth/auth.controller.spec.ts` — 8 integration tests (Supertest, full HTTP stack)

All 16 tests pass with `pnpm test --filter api`. Zero TypeScript errors.

## Package Names (for pnpm filter)

- `--filter api` → apps/api
- `--filter web` → apps/web
- `--filter @kharchapani/shared-types` → packages/shared-types
