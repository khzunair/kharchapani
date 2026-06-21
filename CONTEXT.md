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

## API Structure

```
apps/api/src/
├── main.ts               # Bootstrap: Winston logger, Swagger, ValidationPipe, CORS
├── app.module.ts         # Root: ConfigModule (global), WinstonModule, DatabaseModule, AuthModule
├── app.controller.ts     # GET /api/v1/health → { status, timestamp }
├── database/
│   ├── prisma.service.ts # PrismaClient wrapper (OnModuleInit)
│   └── database.module.ts# Global module exporting PrismaService
└── modules/
    ├── auth/             # JWT auth (BUILT — register, login, JwtGuard, CurrentUser)
    │   ├── auth.service.ts
    │   ├── auth.controller.ts
    │   ├── auth.module.ts
    │   ├── dto/          # RegisterDto, LoginDto
    │   ├── strategies/   # JwtStrategy (passport-jwt)
    │   ├── guards/       # JwtAuthGuard
    │   └── decorators/   # @CurrentUser()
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
| CommonJS module system for API | NestJS decorators + reflect-metadata are most stable with CJS; nodenext requires `.js` extensions on all imports |
| Standard `prisma-client-js` generator | More compatible than the experimental `prisma-client` generator |
| `prisma.config.ts` for datasource config | Prisma 7 moved datasource URL out of `schema.prisma` into `prisma.config.ts` using `defineConfig`. Seed config also lives here. |
| `tsconfig.build.json` excludes `prisma/` and `prisma.config.ts` | Prevents seed/config from being compiled by `nest build` |
| Docker build context = repo root | Needed to access workspace packages (`packages/`) during multi-stage Docker build |
| Global categories via `familyId: null` | Default Pakistani categories seeded with null familyId; family-specific categories have a familyId |
| `@nestjs/config` for env vars | Loads `.env` globally; no manual dotenv wiring needed in NestJS app |
| `@Global()` on DatabaseModule | PrismaService injected everywhere without re-importing DatabaseModule |
| JWT with 7-day expiry | Simple for household app; refresh tokens deferred until needed |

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
- `POST /api/v1/auth/register` — register new user, returns `{ user, token }`
- `POST /api/v1/auth/login` — login, returns `{ user, token }`
- Swagger docs at `GET /api/docs`

## Auth Flow

1. Client sends `POST /auth/register` or `POST /auth/login`
2. Response includes a signed JWT (7-day expiry)
3. Client sends `Authorization: Bearer <token>` on protected routes
4. `JwtAuthGuard` validates the token via `JwtStrategy`
5. `@CurrentUser()` decorator extracts `{ id, email, familyId }` from the request

## Package Names (for pnpm filter)

- `--filter api` → apps/api
- `--filter web` → apps/web
- `--filter @kharchapani/shared-types` → packages/shared-types
