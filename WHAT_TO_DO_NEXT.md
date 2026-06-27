# What To Do Next

Ordered by dependency — each phase unlocks the next.

---

## Phase 0 — Wallet & Fintech System ✅ (done)

Redis + BullMQ + wallet ledger + async bill payments.

- [x] Install @nestjs/bullmq, bullmq, ioredis, @nestjs/cache-manager, cache-manager-ioredis-yet
- [x] Add Redis service to docker-compose.yml
- [x] Add Wallet, Transaction, PayoutJob models to Prisma schema
- [x] Create CacheModule (global, Redis-backed via ioredis)
- [x] Create WalletService + Controller: getBalance (cached), topUp, deductExpense, transfer (all with idempotency keys and transactions)
- [x] Create QueueModule with BullMQ + bill-payment processor
- [x] Auto-create wallet when family is created (FamiliesService)
- [x] Update BillsService.markPaid() to queue async payment processing
- [x] Add GET /bills/jobs/:jobId to check payment status
- [x] 9 wallet unit tests + 5 integration tests + 3 queue tests
- [x] Update CONTEXT.md with wallet architecture, endpoints, and technical decisions
- [x] Update WHAT_TO_DO_NEXT.md with completed phase

Migration needed: `npx prisma migrate dev --name add-wallet-system` (run after Docker is up)

---

## Phase 1 — First Run ✅ (done)

Prisma config, schema, seed, and health endpoint are working.

```bash
cp apps/api/.env.example apps/api/.env
# set JWT_SECRET at minimum

docker compose up -d postgres meilisearch

cd apps/api
pnpm prisma:generate
pnpm prisma:migrate     # migration name: "init"
pnpm prisma db seed

pnpm dev --filter api
# → http://localhost:3000/api/v1/health
# → http://localhost:3000/api/docs
```

---

## Phase 2 — Auth Module ✅ (done)

`src/modules/auth/` — complete.

- [x] `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcrypt`, `@types/bcrypt`, `@types/passport-jwt`
- [x] `RegisterDto`, `LoginDto` (class-validator + Swagger decorators)
- [x] `AuthService` — `register`, `login`, `validateUser`
- [x] `AuthController` — `POST /register` (201 + user), `POST /login` (200 + access_token), `GET /me` (guarded)
- [x] `JwtStrategy` — validates Bearer token, calls `validateUser` on each request
- [x] `JwtAuthGuard`, `@CurrentUser()` decorator
- [x] `AuthModule` wired into `AppModule`
- [x] Unit tests: `auth.service.spec.ts` (5 tests)
- [x] Integration tests: `auth.controller.spec.ts` (8 Supertest tests)

---

## Phase 3 — Prisma Service ✅ (done)

`src/database/` — complete.

- [x] `PrismaService` — extends PrismaClient with `pg.Pool` + `PrismaPg` adapter (Prisma 7 requirement)
- [x] `DatabaseModule` — `@Global()`, exports PrismaService
- [x] Imported in `AppModule`

---

## Phase 4 — Core Domain Modules ✅ (done)

### 4a. Families Module ✅
- [x] `POST /families` — create family, creator becomes ADMIN (via Prisma transaction)
- [x] `GET /families/me` — get current user's family + members
- [x] `POST /families/invite` — invite existing user by email (ADMIN only)
- [x] 7 unit tests + 5 integration tests

### 4b. Categories Module ✅
- [x] `GET /categories` — list global + family-specific categories
- [x] `POST /categories` — create family-specific category
- [x] 3 unit tests + 4 integration tests

### 4c. Expenses Module ✅
- [x] `POST /expenses` — create expense
- [x] `GET /expenses` — paginated + filtered (categoryId, date range, amount range, sort)
- [x] `GET /expenses/:id` — single expense
- [x] `PATCH /expenses/:id` — update (owner only)
- [x] `DELETE /expenses/:id` — delete (owner only)
- [x] 8 unit tests + 8 integration tests

### 4d. Bills Module ✅
- [x] `GET /bills` — list with computed `daysUntilDue`
- [x] `POST /bills` — create recurring bill
- [x] `PATCH /bills/:id/pay` — mark paid (updates `lastPaidDate`)
- [x] `DELETE /bills/:id` — delete
- [x] 5 unit tests + 5 integration tests

### 4e. Budgets Module ✅
- [x] `GET /budgets/:year/:month` — budget goals with `actualSpent`, `remaining`, `percentUsed`
- [x] `POST /budgets` — set/update budget goal (upsert)
- [x] 3 unit tests + 4 integration tests

### Dashboard Summary ✅
- [x] `GET /dashboard/summary` — month totals, category breakdown, top 5 expenses, budget status, upcoming bills
- [x] 3 integration tests

---

## Phase 5 — AI Integration

- [ ] Install `@anthropic-ai/sdk`
- [ ] `AiService` — categorize expense description, generate monthly insights
- [ ] `POST /ai/categorize` → Claude returns suggested categoryId
- [ ] `GET /ai/insights/:month/:year` → generate + cache in AiInsight table
- [ ] Wire auto-categorize into `ExpensesService.create()` when `aiCategorized: true`

---

## Phase 6 — Search

- [ ] Install `meilisearch`
- [ ] `SearchService` — index expenses on create/update
- [ ] `GET /search?q=...` — full-text across expenses

---

## Phase 7 — Reports

- [ ] `GET /reports/monthly/:year/:month` — spend by category
- [ ] `GET /reports/yearly/:year` — month-by-month totals
- [ ] `GET /reports/trends` — compare last 3 months

---

## Phase 8 — Stripe Subscriptions

- [ ] Install `stripe`
- [ ] `POST /stripe/webhook` (raw body — wire before JSON parser)
- [ ] `POST /stripe/checkout` — create checkout session for FAMILY plan
- [ ] Handle `checkout.session.completed` → update Subscription record
- [ ] `SubscriptionGuard` — block features behind FAMILY plan

---

## Phase 9 — File Uploads (Receipts)

- [ ] Install `cloudinary` + `multer`
- [ ] `POST /expenses/:id/receipt` — upload to Cloudinary, store URL

---

## Phase 10 — Web Dashboard

- [ ] `/login`, `/register` — call API, store JWT in httpOnly cookie
- [ ] `/expenses` — list + add form
- [ ] `/bills` — list, mark-paid button
- [ ] `/budget` — budget vs actuals bar chart (`recharts`)
- [ ] `/reports` — monthly/yearly charts
- [ ] `/family` — invite members

---

## Ongoing

- [ ] Add `.env.test` with separate test DB for e2e tests
- [ ] GitHub Actions: `pnpm install → pnpm build → pnpm test`
- [ ] HTTP request logging middleware (Winston already wired)
- [ ] Rate limiting (`@nestjs/throttler`)
- [ ] `helmet` for security headers
