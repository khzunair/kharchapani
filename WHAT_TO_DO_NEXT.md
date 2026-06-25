# What To Do Next

Ordered by dependency — each phase unlocks the next.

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
- [x] Unit tests: `auth.service.spec.ts` (9 tests)
- [x] Integration tests: `auth.controller.spec.ts` (8 Supertest tests)

---

## Phase 3 — Prisma Service ✅ (done)

`src/database/` — complete.

- [x] `PrismaService` — extends PrismaClient with `pg.Pool` + `PrismaPg` adapter (Prisma 7 requirement)
- [x] `DatabaseModule` — `@Global()`, exports PrismaService
- [x] Imported in `AppModule`

---

## Phase 4 — Core Domain Modules

Build in this order:

### 4a. Families Module
- [ ] `POST /families` — create family, set requesting user as ADMIN
- [ ] `GET /families/me` — get current user's family

### 4b. Categories Module
- [ ] `GET /categories` — list global + family-specific categories
- [ ] `POST /categories` — create family-specific category (ADMIN only)

### 4c. Expenses Module
- [ ] `POST /expenses` — create expense (optional AI categorization)
- [ ] `GET /expenses` — list with filters: date range, category, familyId
- [ ] `PATCH /expenses/:id` — update
- [ ] `DELETE /expenses/:id` — delete

### 4d. Bills Module
- [ ] `GET /bills` — list with days-until-due computed
- [ ] `POST /bills` — create bill
- [ ] `PATCH /bills/:id/pay` — mark paid (updates lastPaidDate)

### 4e. Budgets Module
- [ ] `GET /budgets/:month/:year` — budget vs actuals
- [ ] `POST /budgets` — set monthly budget goal per category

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
