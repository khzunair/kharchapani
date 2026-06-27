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
| Cache | Redis (7-alpine) | 7 via ioredis |
| Queue | BullMQ | latest (with @nestjs/bullmq) |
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
├── app.module.ts         # Root: ConfigModule (global), WinstonModule, DatabaseModule, all feature modules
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
    ├── cache/            # Redis caching (complete)
    │   ├── cache.service.ts     # get, set, del, flush
    │   ├── cache.module.ts      # @Global(), ioredis via cache-manager
    │   └── dto/                 # N/A
    ├── wallet/           # Wallet + transaction ledger (complete)
    │   ├── wallet.service.ts    # createWallet, getBalance (cached), topUp, deductExpense, transfer
    │   ├── wallet.controller.ts # GET /wallet, POST /top-up, POST /transfer, GET /transactions
    │   ├── wallet.module.ts
    │   ├── wallet.service.spec.ts
    │   ├── wallet.controller.spec.ts
    │   └── dto/                 # TopUpDto, TransferDto, WalletResponseDto, ListTransactionsDto
    ├── queue/            # BullMQ async job processing (complete)
    │   ├── queue.service.ts     # queueBillPayment, getJobStatus
    │   ├── queue.module.ts      # BullModule.forRoot + registerQueue
    │   ├── queue.service.spec.ts
    │   └── processors/
    │       └── bill-payment.processor.ts # Process payment + retry logic
    ├── families/         # Family management (updated)
    │   ├── families.service.ts  # create (now also creates wallet), getMyFamily, inviteMember
    │   ├── families.controller.ts
    │   ├── families.module.ts
    │   └── dto/                 # CreateFamilyDto, InviteMemberDto
    ├── categories/       # Category CRUD (complete)
    │   ├── categories.service.ts # list, create
    │   ├── categories.controller.ts
    │   ├── categories.module.ts
    │   └── dto/                 # CreateCategoryDto
    ├── expenses/         # Expense CRUD (complete)
    │   ├── expenses.service.ts  # create, list (paginated+filtered), findOne, update, remove
    │   ├── expenses.controller.ts
    │   ├── expenses.module.ts
    │   └── dto/                 # CreateExpenseDto, UpdateExpenseDto, ListExpensesDto
    ├── bills/            # Bill reminders + async payment processing (updated)
    │   ├── bills.service.ts     # list, create, markPaid (now queues payment), getJobStatus
    │   ├── bills.controller.ts  # Added GET /jobs/:jobId endpoint
    │   ├── bills.module.ts
    │   └── dto/                 # CreateBillDto
    ├── budgets/          # Budget goals (complete)
    │   ├── budgets.service.ts   # getMonthBudgets (with actualSpent), createOrUpdate (upsert)
    │   ├── budgets.controller.ts
    │   ├── budgets.module.ts
    │   └── dto/                 # CreateBudgetDto
    ├── dashboard/        # Dashboard summary (complete)
    │   ├── dashboard.service.ts  # getSummary — month totals, category breakdown, top 5, budget status, upcoming bills
    │   ├── dashboard.controller.ts
    │   └── dashboard.module.ts
    ├── ai/               # Claude AI insights (stub)
    ├── stripe/           # Stripe subscriptions (stub)
    ├── search/           # MeiliSearch integration (stub)
    └── reports/          # Expense reports (stub)
```

## Prisma Schema Models

- **User** — id, email, name, passwordHash, role (ADMIN/MEMBER), familyId
- **Family** — id, name
- **Wallet** — id, balance (Decimal), currency (default PKR), familyId (unique)
- **Transaction** — id, type (TOP_UP/EXPENSE_DEDUCTION/TRANSFER/BILL_PAYMENT/REFUND), amount, description, fromWalletId, toWalletId, idempotencyKey (unique), status (PENDING/COMPLETED/FAILED/REVERSED), metadata (JSON), familyId, userId, createdAt
- **PayoutJob** — id, billId, amount, status (QUEUED/PROCESSING/COMPLETED/FAILED/RETRYING), attempts, maxAttempts, error, processedAt, familyId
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
| `validateUser` on AuthService | JwtStrategy calls it on every authenticated request to verify the user still exists — returns fresh data including familyId |
| `import request from 'supertest'` | `@types/supertest` v7 removed namespace export — must use default import |
| Winston logger via `new Logger(Name)` | `app.useLogger(winston)` in main.ts makes NestJS's Logger use Winston globally; no need to inject directly |
| Controller specs mock the Service (not Prisma) | Keeps HTTP-layer tests fast and focused; service specs mock Prisma directly |
| `overrideGuard(JwtAuthGuard)` in controller specs | Avoids setting up full Passport stack; mock guard injects `req.user` directly |
| Offset pagination on expenses | Simpler than cursor for filter/sort combos; cursor migration is easy when needed |
| `BudgetGoal.upsert` with `familyId_categoryId_month_year` key | Schema has `@@unique` on these four fields; upsert means POST /budgets is idempotent |
| `daysUntilDue` computed at read time | Bills don't store computed dates; dueDay (1–31) is the source of truth |
| Wallet balance cached in Redis 30s | Reduces DB load on balance reads; auto-invalidated on mutations |
| Double-entry bookkeeping for transfers | Two Transaction records (debit + credit) ensure audit trail integrity |
| Idempotency key (unique) on all wallet mutations | Prevents accidental duplicate charges; keyed by operation (top-up, expense, transfer) |
| Atomic PostgreSQL transactions for wallet ops | `$transaction(serializable)` ensures balance never goes negative, prevents race conditions |
| Bill payment async via BullMQ queue | Marks bill paid immediately; payment processing happens in background with 3 retries |
| PayoutJob table tracks async bill payments | Record status (QUEUED/PROCESSING/COMPLETED/FAILED/RETRYING), attempts, and error messages |
| Auto-create wallet on family creation | FamiliesService calls WalletService.createWallet after family is created |

## Environment Variables (apps/api/.env)

```
DATABASE_URL=postgresql://kharchapani:password@localhost:5432/kharchapani
JWT_SECRET=...
STRIPE_SECRET_KEY=sk_test_...
ANTHROPIC_API_KEY=sk-ant-...
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=masterKey123
CLOUDINARY_URL=cloudinary://...
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379
PORT=3000
```

## Docker Services

| Service | Port | Credentials |
|---|---|---|
| api | 3001 (host) → 3000 (container) | — |
| postgres | 5432 | user: kharchapani / pass: password / db: kharchapani |
| meilisearch | 7700 | master key: masterKey123 |
| redis | 6379 | none (auth disabled) |

## Seed Data — Default Categories

13 global categories (familyId = null):
Electricity/بجلی, Gas/گیس, Internet/انٹرنیٹ, Phone/فون, Grocery/گروسری, Transport/سواری, Rent/کرایہ, School Fees/فیس, Medical/طبی, Food & Dining/کھانا, Shopping/خریداری, Recharge/ریچارج, Other/دیگر

## API Endpoints (implemented)

### Health
- `GET /api/v1/health` — health check, returns `{ status: "ok", timestamp }`

### Auth
- `POST /api/v1/auth/register` — register new user, returns user object (no passwordHash)
- `POST /api/v1/auth/login` — login, returns `{ access_token }`
- `GET /api/v1/auth/me` — protected (JwtAuthGuard), returns current user

### Families
- `POST /api/v1/families` — create family (caller becomes ADMIN via transaction)
- `GET /api/v1/families/me` — get current user's family + all members
- `POST /api/v1/families/invite` — invite existing user by email (ADMIN only)

### Categories
- `GET /api/v1/categories` — list global categories + family-specific categories
- `POST /api/v1/categories` — create family-specific category

### Expenses
- `POST /api/v1/expenses` — create expense
- `GET /api/v1/expenses` — paginated list; query params: `page`, `limit`, `categoryId`, `startDate`, `endDate`, `minAmount`, `maxAmount`, `sortBy` (date|amount), `sortOrder` (asc|desc)
- `GET /api/v1/expenses/:id` — single expense
- `PATCH /api/v1/expenses/:id` — update (owner only)
- `DELETE /api/v1/expenses/:id` — delete (owner only), returns 204

### Bills
- `GET /api/v1/bills` — list active bills with `daysUntilDue` computed from `dueDay`
- `POST /api/v1/bills` — create recurring bill
- `PATCH /api/v1/bills/:id/pay` — mark as paid (sets `lastPaidDate = now`)
- `DELETE /api/v1/bills/:id` — delete bill, returns 204

### Budgets
- `GET /api/v1/budgets/:year/:month` — budget goals with `actualSpent`, `remaining`, `percentUsed` calculated from expenses
- `POST /api/v1/budgets` — set/update monthly budget goal for a category (upsert)

### Dashboard
- `GET /api/v1/dashboard/summary` — current month summary: `totalSpentThisMonth`, `categoryBreakdown`, `topExpenses` (top 5), `budgetStatus`, `upcomingBills` (due within 7 days)

### Wallet
- `GET /api/v1/wallet` — get wallet balance (cached 30s)
- `POST /api/v1/wallet/top-up` — add funds { amount, idempotencyKey }
- `POST /api/v1/wallet/transfer` — transfer to another family { toFamilyId, amount, idempotencyKey }
- `GET /api/v1/wallet/transactions` — list transactions (paginated, filterable by type/date)

### Bills (updated)
- `GET /api/v1/bills` — list with `daysUntilDue`
- `POST /api/v1/bills` — create bill
- `PATCH /api/v1/bills/:id/pay` — mark paid + queue payment → { jobId, status: "QUEUED" }
- `GET /api/v1/bills/jobs/:jobId` — check payment job status
- `DELETE /api/v1/bills/:id` — delete

### Swagger docs
- `GET /api/docs`

## Auth Flow

1. Client sends `POST /auth/register` or `POST /auth/login`
2. Login returns `{ access_token }` (JWT signed with JWT_SECRET, 7-day expiry)
3. Client sends `Authorization: Bearer <token>` on protected routes
4. `JwtAuthGuard` → `JwtStrategy.validate()` → `authService.validateUser()` → DB lookup by user id
5. `@CurrentUser()` decorator extracts fresh `{ id, email, name, role, familyId }` from `req.user`

## Test Coverage

- `src/app.controller.spec.ts` — health endpoint (1 test)
- `src/modules/auth/auth.service.spec.ts` — 5 unit tests (register, login, validateUser)
- `src/modules/auth/auth.controller.spec.ts` — 8 integration tests (Supertest, full HTTP stack)
- `src/modules/families/families.service.spec.ts` — 7 unit tests
- `src/modules/families/families.controller.spec.ts` — 5 integration tests
- `src/modules/categories/categories.service.spec.ts` — 3 unit tests
- `src/modules/categories/categories.controller.spec.ts` — 4 integration tests
- `src/modules/expenses/expenses.service.spec.ts` — 8 unit tests
- `src/modules/expenses/expenses.controller.spec.ts` — 8 integration tests
- `src/modules/bills/bills.service.spec.ts` — 5 unit tests
- `src/modules/bills/bills.controller.spec.ts` — 5 integration tests
- `src/modules/budgets/budgets.service.spec.ts` — 3 unit tests
- `src/modules/budgets/budgets.controller.spec.ts` — 4 integration tests
- `src/modules/dashboard/dashboard.controller.spec.ts` — 3 integration tests

**Total: 94 tests, all passing. Zero TypeScript errors.**

## Package Names (for pnpm filter)

- `--filter api` → apps/api
- `--filter web` → apps/web
- `--filter @kharchapani/shared-types` → packages/shared-types
