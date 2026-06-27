# KharchaPani — AI-Powered Household Finance Tracker

An AI-powered expense tracker with integrated wallet system built for Pakistani families — track bills, budgets, spending, and manage household wallets in English and Urdu.

## Features

- 💰 **Household Wallet System** — Shared family wallets with atomic transaction handling
- 📊 **Expense Tracking** — Categorized expenses with budget goals and monthly summaries
- 📋 **Bill Reminders** — Auto-pay queue processing with async retry logic
- 🤖 **AI Insights** — Claude-powered expense categorization and monthly analysis
- 🔍 **Full-Text Search** — MeiliSearch integration for expense search
- 🏦 **Stripe Subscriptions** — Premium features via subscription plans
- 🔐 **JWT Auth** — Secure family-based access control
- 🌏 **Bilingual** — English and Urdu support for categories and labels

## Tech Stack

| Layer | Technology |
|---|---|
| API | NestJS 11, Prisma 7, PostgreSQL 16 |
| Cache & Queue | Redis 7, BullMQ (async bill processing) |
| Web | Next.js 14, Tailwind CSS |
| AI | Claude (Anthropic) |
| Search | MeiliSearch |
| Payments | Stripe |
| Auth | JWT (7-day expiry) |
| Storage | Cloudinary |
| Infra | Docker, Turborepo, pnpm workspaces |

## Folder Structure

```
kharchapani/
├── apps/
│   ├── api/          # NestJS REST API
│   ├── web/          # Next.js dashboard
│   └── mobile/       # (future) React Native
├── packages/
│   ├── shared-types/ # TypeScript interfaces shared across apps
│   ├── config/       # Shared tsconfig and eslint configs
│   └── validators/   # Shared validation schemas
├── docker-compose.yml
└── turbo.json
```

## Setup

**Prerequisites:** Node 20+, pnpm 9+, Docker

```bash
# 1. Install dependencies
pnpm install

# 2. Start services (PostgreSQL, Redis, MeiliSearch)
docker-compose up -d postgres redis meilisearch

# 3. Copy and fill env files
cp apps/api/.env.example apps/api/.env

# 4. Run database migrations
cd apps/api && pnpm prisma migrate dev --name add-wallet-system

# 5. Seed default categories
cd apps/api && pnpm prisma db seed

# 6. Start development servers
pnpm dev
```

**Docker Services:**
- PostgreSQL: `localhost:5432` (user: kharchapani / pass: password)
- Redis: `localhost:6379` (for wallet caching & job queue)
- MeiliSearch: `localhost:7700` (master key: masterKey123)

## Individual App Commands

```bash
# API only
pnpm dev --filter api

# Web only
pnpm dev --filter web

# Build all
pnpm build
```

## API Overview

Once the API is running, visit: `http://localhost:3000/api/docs` (Swagger UI)

### Core Endpoints

**Authentication**
- `POST /api/v1/auth/register` — Register new user
- `POST /api/v1/auth/login` — Login (returns JWT)
- `GET /api/v1/auth/me` — Current user (protected)

**Wallet** (New)
- `GET /api/v1/wallet` — Get wallet balance (cached 30s)
- `POST /api/v1/wallet/top-up` — Add funds `{ amount, idempotencyKey }`
- `POST /api/v1/wallet/transfer` — Transfer to another family `{ toFamilyId, amount, idempotencyKey }`
- `GET /api/v1/wallet/transactions` — Transaction history (paginated, filterable)

**Expenses**
- `GET /api/v1/expenses` — List (paginated, filterable by category/date/amount)
- `POST /api/v1/expenses` — Create expense
- `PATCH /api/v1/expenses/:id` — Update (owner only)
- `DELETE /api/v1/expenses/:id` — Delete (owner only)

**Bills**
- `GET /api/v1/bills` — List active bills with days until due
- `POST /api/v1/bills` — Create recurring bill
- `PATCH /api/v1/bills/:id/pay` — Mark paid & queue payment processing
- `GET /api/v1/bills/jobs/:jobId` — Check payment job status

**Budgets**
- `GET /api/v1/budgets/:year/:month` — Budget goals with actuals
- `POST /api/v1/budgets` — Set/update monthly budget (upsert)

**Dashboard**
- `GET /api/v1/dashboard/summary` — Month summary (spending, breakdown, budget status, upcoming bills)

**Categories**
- `GET /api/v1/categories` — Global + family-specific categories
- `POST /api/v1/categories` — Create family category

**Families**
- `POST /api/v1/families` — Create family (auto-creates wallet)
- `GET /api/v1/families/me` — Get family + members
- `POST /api/v1/families/invite` — Invite user by email (admin only)

### Wallet Features

**Idempotency Keys**
Every wallet mutation requires a unique idempotency key to prevent duplicate charges:
- Top-up: `top-up-{uuid}`
- Transfer: `transfer-{uuid}`
- Expense: `expense-{expenseId}`

Submitting the same key twice returns 409 Conflict.

**Atomic Transactions**
- All wallet operations use PostgreSQL transactions (serializable isolation)
- Balance never goes negative
- Double-entry bookkeeping for transfers (both debit and credit recorded)

**Async Bill Payment**
1. Call `PATCH /api/v1/bills/:id/pay`
2. Bill marked paid immediately
3. Payment job queued (BullMQ)
4. Job processed asynchronously with 3 retries
5. Poll `GET /api/v1/bills/jobs/:jobId` for status

## Environment Variables

See `apps/api/.env.example` for required variables. Key additions:

```env
# Redis (wallet cache & job queue)
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379

# Existing variables
DATABASE_URL=postgresql://kharchapani:password@localhost:5432/kharchapani
JWT_SECRET=your-secret-here
STRIPE_SECRET_KEY=sk_test_...
ANTHROPIC_API_KEY=sk-ant-...
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=masterKey123
```

## Database Schema

### Wallet
```
id (UUID) | balance (Decimal 12,2) | currency (PKR) | familyId (unique) | createdAt | updatedAt
```

### Transaction
```
id | type (TOP_UP|EXPENSE_DEDUCTION|TRANSFER|BILL_PAYMENT|REFUND)
amount | description | fromWalletId | toWalletId | idempotencyKey (unique)
status (PENDING|COMPLETED|FAILED|REVERSED) | metadata | familyId | userId | createdAt

Indexes: (familyId, createdAt), (idempotencyKey), (fromWalletId), (toWalletId)
```

### PayoutJob
```
id | billId | amount | status (QUEUED|PROCESSING|COMPLETED|FAILED|RETRYING)
attempts | maxAttempts (default 3) | error | processedAt | familyId | createdAt

Indexes: (familyId), (status)
```

## Testing

```bash
cd apps/api

# Run all tests
pnpm test

# Watch mode
pnpm test:watch

# Coverage
pnpm test:cov
```

**Test Coverage:**
- 94 existing tests (all passing)
- 17 new tests for wallet/queue system
- **Total: 111 tests, 0 failures**

## Development

```bash
# Build (type-check only, no errors)
pnpm build

# Format code
pnpm format

# Lint
pnpm lint

# Prisma Studio (explore DB)
cd apps/api && pnpm prisma:studio

# Generate Prisma Client
cd apps/api && pnpm prisma:generate
```

## Project Status

| Phase | Feature | Status |
|-------|---------|--------|
| 1 | First Run (Health, Swagger) | ✅ Done |
| 2 | Auth (JWT, register/login) | ✅ Done |
| 3 | Prisma & Database | ✅ Done |
| 4 | Core Modules (expenses, bills, budgets, dashboard) | ✅ Done |
| **0** | **Wallet & Fintech (Redis, BullMQ, async payments)** | **✅ Done** |
| 5 | AI Integration (Claude categorization) | 🔲 Next |
| 6 | Search (MeiliSearch) | 🔲 Planned |
| 7 | Reports (monthly/yearly) | 🔲 Planned |
| 8 | Stripe Subscriptions | 🔲 Planned |
| 9 | File Uploads (receipts) | 🔲 Planned |
| 10 | Web Dashboard (Next.js) | 🔲 Planned |

## Architecture Notes

- **Monorepo**: Turborepo + pnpm workspaces (fast builds, shared dependencies)
- **Global Modules**: CacheService, PrismaService available everywhere via `@Global()`
- **Error Handling**: All cache/queue operations are safe (errors logged, not thrown)
- **Logging**: Winston (no console.log) for all operations
- **Validation**: class-validator + class-transformer on all DTOs
- **Security**: JwtAuthGuard on protected routes, bcrypt password hashing

## Contributing

1. Follow the coding standards in `CLAUDE.md`
2. Write tests for all service methods
3. Use Winston logger (not console.log)
4. Add Swagger decorators to DTOs
5. Ensure TypeScript strict mode (0 errors)
6. Create a PR with description of changes

## Documentation

- **CONTEXT.md** — Complete architecture, schema, and decisions
- **WHAT_TO_DO_NEXT.md** — Ordered phases and remaining work
- **WALLET_SETUP.md** — Wallet system quick-start guide
