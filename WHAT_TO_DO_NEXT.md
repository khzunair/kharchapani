# What To Do Next

Ordered by dependency — each phase unlocks the next.

---

## Phase 1 — First Run ✅ (done)

Prisma config, schema, seed, and health endpoint are working.

```bash
# Copy and fill env
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env — set real values for JWT_SECRET at minimum

# Start databases
docker compose up -d postgres meilisearch

# Generate Prisma client
cd apps/api && pnpm prisma:generate

# Run first migration (creates all tables)
pnpm prisma:migrate
# When prompted for migration name: "init"

# Seed default categories
pnpm prisma db seed

# Start API
pnpm dev --filter api
# → http://localhost:3000/api/v1/health should return { status: "ok" }
# → http://localhost:3000/api/docs for Swagger UI
```

---

## Phase 2 — Auth Module ✅ (done)

Implemented in `src/modules/auth/`:

- [x] Installed `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcrypt`, `@types/bcrypt`, `@types/passport-jwt`
- [x] `AuthService` — register (bcrypt hash), login (JWT)
- [x] `AuthController` — `POST /auth/register`, `POST /auth/login`
- [x] `JwtStrategy` — validates Bearer token
- [x] `JwtAuthGuard` — protects routes
- [x] `@CurrentUser()` decorator — extracts `{ id, email, familyId }` from request
- [x] `RegisterDto`, `LoginDto` with class-validator decorators
- [x] `AuthModule` wired into `AppModule`
- [x] Unit tests: `auth.service.spec.ts` (6 tests, all passing)

---

## Phase 3 — Prisma Service ✅ (done)

- [x] `src/database/prisma.service.ts` — extends `PrismaClient`, `OnModuleInit`
- [x] `src/database/database.module.ts` — `@Global()`, exports `PrismaService`
- [x] `DatabaseModule` imported in `AppModule`

---

## Phase 4 — Core Domain Modules

Build in this order (each depends on the previous):

### 4a. Families Module
- [ ] `POST /families` — create family (admin only)
- [ ] `GET /families/me` — get current user's family

### 4b. Categories Module
- [ ] `GET /categories` — list global + family categories
- [ ] `POST /categories` — create family-specific category

### 4c. Expenses Module
- [ ] `POST /expenses` — create expense (with optional AI categorization)
- [ ] `GET /expenses` — list expenses (filter by date range, category, familyId)
- [ ] `PATCH /expenses/:id` — update expense
- [ ] `DELETE /expenses/:id` — soft delete or hard delete

### 4d. Bills Module
- [ ] `GET /bills` — list bills with days-until-due calculated
- [ ] `POST /bills` — create bill
- [ ] `PATCH /bills/:id/pay` — mark bill as paid (updates lastPaidDate)

### 4e. Budgets Module
- [ ] `GET /budgets/:month/:year` — get budget vs actuals for a month
- [ ] `POST /budgets` — set monthly budget goal per category

---

## Phase 5 — AI Integration

- [ ] Install `@anthropic-ai/sdk`
- [ ] Create `AiService` in `src/modules/ai/`
- [ ] `POST /ai/categorize` — send expense description → Claude returns suggested categoryId
- [ ] `GET /ai/insights/:month/:year` — generate monthly spending insights, cache in `AiInsight` table
- [ ] Wire auto-categorization into `ExpensesService.create()` when `aiCategorized: true`

**Prompt suggestion:** Send category list + expense description to Claude, ask for best match category ID.

---

## Phase 6 — Search

- [ ] Install `meilisearch` npm package
- [ ] Create `SearchService` — index expenses on create/update, search by description/vendor
- [ ] `GET /search?q=...` — full-text search across expenses
- [ ] Sync existing expenses to MeiliSearch index on startup (or via a migration script)

---

## Phase 7 — Reports

- [ ] `GET /reports/monthly/:year/:month` — total spend by category
- [ ] `GET /reports/yearly/:year` — month-by-month totals
- [ ] `GET /reports/trends` — compare last 3 months

---

## Phase 8 — Stripe Subscriptions

- [ ] Install `stripe` package
- [ ] Create webhook endpoint `POST /stripe/webhook` (raw body — configure before JSON parsing)
- [ ] `POST /stripe/checkout` — create Stripe checkout session for FAMILY plan
- [ ] Handle `checkout.session.completed` webhook → update `Subscription` record
- [ ] Create `SubscriptionGuard` — block features behind FAMILY plan

---

## Phase 9 — File Uploads (Receipts)

- [ ] Install `cloudinary` and `multer`
- [ ] `POST /expenses/:id/receipt` — upload receipt image to Cloudinary, store URL in expense
- [ ] Add `@nestjs/multer` config with file size/type limits

---

## Phase 10 — Web Dashboard

Fill in the Next.js pages in `apps/web/src/app/`:

- [ ] `/login` and `/register` pages — call API auth endpoints
- [ ] Store JWT in httpOnly cookie (use Next.js route handler as proxy)
- [ ] `/expenses` — expense list + add form
- [ ] `/bills` — bill list, mark-paid button
- [ ] `/budget` — budget vs actuals bar chart (use `recharts`)
- [ ] `/reports` — monthly/yearly charts
- [ ] `/family` — invite members, manage family

---

## Ongoing

- [ ] Add `pnpm test` to CI — `pnpm test --filter api` runs Jest unit tests
- [ ] Add `.env.test` with a separate test database URL
- [ ] Set up GitHub Actions: `pnpm install → pnpm build → pnpm test`
- [ ] Add request logging middleware (Winston already wired — add HTTP request log)
- [ ] Add rate limiting (`@nestjs/throttler`)
- [ ] Add `helmet` for security headers
