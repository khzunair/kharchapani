# KharchaPani — AI-Powered Household Finance Tracker

> An intelligent expense tracker with integrated wallet system built for Pakistani families. Track bills, budgets, spending, and manage household wallets collaboratively in English and Urdu.

**Status:** Core API operational ✅ | Web dashboard in development

---

## 🚀 Quick Start (5 minutes)

### Prerequisites
- **Node.js** 20+ ([Download](https://nodejs.org))
- **pnpm** 9+ (`npm install -g pnpm`)
- **Docker Desktop** ([Download](https://www.docker.com/products/docker-desktop))
- **Git**

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/khzunair/kharchapani.git
cd kharchapani

# 2. Install dependencies
pnpm install

# 3. Start Docker services (PostgreSQL, Redis, MeiliSearch)
docker-compose up -d

# 4. Setup environment
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env if needed (defaults work with docker-compose)

# 5. Setup database
cd apps/api
pnpm prisma:generate    # Generate Prisma client
pnpm prisma:migrate     # Run migrations
cd ../..

# 6. Start the API
pnpm --filter api start:prod
# OR for development with auto-reload:
pnpm --filter api dev
```

**API is now running at:** `http://localhost:3000`
- **Health Check:** `http://localhost:3000/api/v1/health`
- **Swagger Docs:** `http://localhost:3000/api/docs`

---

## 📦 What's Included

### Features
- 💰 **Household Wallet System** — Shared family wallets with atomic transaction handling
- 📊 **Expense Tracking** — Categorized expenses with budget goals and monthly summaries
- 📋 **Bill Reminders** — Auto-pay queue processing with async retry logic
- 🤖 **AI Insights** — Claude-powered expense categorization and monthly analysis
- 🔍 **Full-Text Search** — MeiliSearch integration for expense search
- 🏦 **Stripe Subscriptions** — Premium features via subscription plans
- 🔐 **JWT Auth** — Secure family-based access control with 7-day token expiry
- 🌏 **Bilingual** — English and Urdu support for categories and labels

### Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Backend** | NestJS | 11 |
| **Database** | PostgreSQL | 16 |
| **ORM** | Prisma | 7 |
| **Cache & Queue** | Redis + BullMQ | 7, 5 |
| **Frontend** | Next.js | 14 |
| **Search** | MeiliSearch | Latest |
| **AI** | Claude API (Anthropic) | Latest |
| **Payments** | Stripe | Latest |
| **Infra** | Docker, Turborepo, pnpm | Latest |
| **Package Manager** | pnpm | 9+ |

---

## 📁 Project Structure

```
kharchapani/
├── apps/
│   ├── api/                          # NestJS REST API (port 3000)
│   │   ├── src/
│   │   │   ├── app.module.ts        # Main app module
│   │   │   ├── main.ts              # Entry point
│   │   │   └── modules/
│   │   │       ├── auth/            # JWT authentication
│   │   │       ├── wallet/          # Wallet operations & transactions
│   │   │       ├── expenses/        # Expense management
│   │   │       ├── bills/           # Bill tracking & reminders
│   │   │       ├── budgets/         # Budget goals
│   │   │       ├── categories/      # Expense categories
│   │   │       ├── dashboard/       # Financial summary
│   │   │       ├── families/        # Family management
│   │   │       ├── cache/           # Redis caching service
│   │   │       └── queue/           # BullMQ job processing
│   │   ├── prisma/
│   │   │   ├── schema.prisma        # Database schema
│   │   │   └── migrations/          # DB migration files
│   │   ├── .env.example             # Environment template
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── build.js                 # Post-build script
│   ├── web/                         # Next.js dashboard (port 3001)
│   └── mobile/                      # React Native (future)
├── packages/
│   ├── shared-types/                # TypeScript interfaces
│   ├── validators/                  # Shared validation schemas
│   └── config/                      # ESLint & TypeScript configs
├── docker-compose.yml               # All services configuration
├── turbo.json                       # Monorepo build config
├── pnpm-workspace.yaml              # Workspace definition
└── README.md
```

---

## 🛠 Development Guide

### Starting Development Server

```bash
# Option 1: Start only the API (with watch mode)
pnpm --filter api dev

# Option 2: Start both API and Web dashboard
pnpm dev

# Option 3: Production build and run
pnpm build --filter api
pnpm --filter api start:prod
```

### Available Commands

```bash
# From project root

# Build all packages
pnpm build

# Run all tests
pnpm test

# Format code (prettier)
pnpm format

# Lint (eslint)
pnpm lint

# Individual app commands
pnpm --filter api dev          # API dev mode
pnpm --filter web dev          # Web dev mode
pnpm --filter api build        # API production build
pnpm --filter api test         # API unit tests
pnpm --filter api test:watch   # API tests in watch mode
pnpm --filter api test:cov     # API with coverage report
```

### Database Management

```bash
# From apps/api directory

# Generate Prisma client (run after schema changes)
pnpm prisma:generate

# Create and run migrations
pnpm prisma:migrate

# Open interactive Prisma Studio
pnpm prisma:studio

# Seed database with initial data
pnpm prisma db seed
```

### Debugging

```bash
# Start API in debug mode (connects to inspector)
pnpm --filter api start:debug

# Then open chrome://inspect in Chrome to debug
```

---

## 🐳 Docker Setup

### Start Services

```bash
# Start all services in background
docker-compose up -d

# Or start specific services only
docker-compose up -d postgres redis meilisearch

# View logs
docker-compose logs -f postgres    # PostgreSQL logs
docker-compose logs -f redis       # Redis logs

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes data)
docker-compose down -v
```

### Service Endpoints

| Service | URL | Credentials |
|---------|-----|-------------|
| **PostgreSQL** | `localhost:5433` | User: `kharchapani` / Pass: `password` |
| **Redis** | `localhost:6379` | No auth (dev mode) |
| **MeiliSearch** | `http://localhost:7700` | Master Key: `masterKey123` |
| **API** | `http://localhost:3000` | JWT auth required |
| **Swagger Docs** | `http://localhost:3000/api/docs` | No auth |

### Database Connection

```
postgresql://kharchapani:password@localhost:5433/kharchapani
```

**Note:** Port `5433` is used (not standard 5432) to avoid conflicts. This is configured in `.env`.

---

## 🔌 API Overview

### Authentication

All API endpoints (except `/health` and login/register) require JWT authentication.

```bash
# Register new user
POST /api/v1/auth/register
{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "secure_password"
}
# Response: { accessToken, user }

# Login
POST /api/v1/auth/login
{
  "email": "user@example.com",
  "password": "secure_password"
}
# Response: { accessToken, user }

# Get current user (protected)
GET /api/v1/auth/me
Headers: Authorization: Bearer <token>
```

### Wallet Endpoints

```bash
# Get wallet balance (cached 30 seconds)
GET /api/v1/wallet
Headers: Authorization: Bearer <token>

# Top-up wallet
POST /api/v1/wallet/top-up
{
  "amount": "5000.00",
  "idempotencyKey": "top-up-uuid-123"
}

# Transfer to another family
POST /api/v1/wallet/transfer
{
  "toFamilyId": "family-uuid",
  "amount": "1000.00",
  "idempotencyKey": "transfer-uuid-456"
}

# Get transaction history (paginated)
GET /api/v1/wallet/transactions?page=1&limit=20&type=TOP_UP
```

### Expense Endpoints

```bash
# List expenses (paginated, filterable)
GET /api/v1/expenses?page=1&limit=20&categoryId=cat-123&startDate=2026-01-01&endDate=2026-12-31

# Create expense
POST /api/v1/expenses
{
  "amount": "500.00",
  "description": "Groceries",
  "categoryId": "cat-123",
  "date": "2026-06-27"
}

# Update expense (owner only)
PATCH /api/v1/expenses/expense-123
{
  "amount": "600.00",
  "description": "Updated description"
}

# Delete expense (owner only)
DELETE /api/v1/expenses/expense-123
```

### Bill Endpoints

```bash
# List active bills with days until due
GET /api/v1/bills

# Create bill
POST /api/v1/bills
{
  "name": "Electricity",
  "dueDay": 15,
  "amountEstimate": "3000.00",
  "reminderDays": 3
}

# Mark bill as paid & queue payment
PATCH /api/v1/bills/bill-123/pay

# Check payment job status
GET /api/v1/bills/jobs/job-123
```

### Budget Endpoints

```bash
# Get monthly budget (with actuals vs. target)
GET /api/v1/budgets/2026/6

# Set/update budget for category
POST /api/v1/budgets
{
  "categoryId": "cat-123",
  "monthlyLimit": "10000.00",
  "month": 6,
  "year": 2026
}
```

### Dashboard Endpoint

```bash
# Get monthly summary (spending, breakdown, budget status, upcoming bills)
GET /api/v1/dashboard/summary
# Response: {
#   totalSpent: "15000.00",
#   spendingByCategory: { ... },
#   budgetStatus: { ... },
#   upcomingBills: [ ... ]
# }
```

### Complete API Documentation

Visit **`http://localhost:3000/api/docs`** for interactive Swagger UI with:
- All endpoints
- Request/response schemas
- Try-it-out functionality
- Authorization setup

---

## 💾 Database Schema

### Users
```sql
id | email | name | passwordHash | role | familyId | createdAt | updatedAt
```

### Families
```sql
id | name | createdAt
-- Has many: users, expenses, bills, budgets, wallet, transactions
```

### Wallet
```sql
id | balance (Decimal 12,2) | currency | familyId (unique) | createdAt | updatedAt
-- Per-family wallet with atomic transactions
```

### Transactions
```sql
id | type (TOP_UP|EXPENSE_DEDUCTION|TRANSFER|BILL_PAYMENT|REFUND)
   | amount | description | fromWalletId | toWalletId
   | idempotencyKey (unique) | status (PENDING|COMPLETED|FAILED|REVERSED)
   | metadata (JSON) | familyId | userId | createdAt

Indexes:
  - (familyId, createdAt) — Fast transaction history
  - (idempotencyKey) — Prevent duplicates
  - (fromWalletId, toWalletId) — Fast lookups
```

### PayoutJobs
```sql
id | billId | amount | status (QUEUED|PROCESSING|COMPLETED|FAILED|RETRYING)
   | attempts | maxAttempts (default 3) | error | processedAt
   | familyId | createdAt

Indexes:
  - (familyId) — Get family jobs
  - (status) — Find pending jobs
```

### Expenses
```sql
id | amount | description | vendor | categoryId | userId | familyId
   | receiptUrl | date | isRecurring | aiCategorized | createdAt | updatedAt

Indexes:
  - (familyId, date) — Fast monthly queries
  - (categoryId, userId) — Fast filtering
```

### Bills
```sql
id | name | amountEstimate | dueDay | reminderDays | isActive
   | familyId | lastPaidDate | createdAt

Index:
  - (familyId) — Get family bills
```

### Categories
```sql
id | name | nameUrdu | icon | color | familyId (nullable)
-- Nullable familyId allows global + family-specific categories
```

### Budgets
```sql
id | monthlyLimit | month | year | categoryId | familyId | createdAt

Unique:
  - (familyId, categoryId, month, year) — One budget per category/month
```

---

## 🧪 Testing

### Run Tests

```bash
cd apps/api

# Run all tests
pnpm test

# Run specific test file
pnpm test -- wallet.service.spec.ts

# Watch mode (re-run on changes)
pnpm test:watch

# Generate coverage report
pnpm test:cov
```

### Test Coverage

- ✅ 111 total tests
- ✅ Auth service (registration, login, JWT)
- ✅ Wallet service (top-up, transfer, transactions)
- ✅ Expense management
- ✅ Bill processing
- ✅ Budget tracking
- ✅ Queue/async processing

---

## 📝 Environment Variables

Create `apps/api/.env` from `.env.example`:

```env
# Database
DATABASE_URL=postgresql://kharchapani:password@localhost:5433/kharchapani

# Redis (wallet cache & job queue)
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=change-me-in-production-long-random-string

# AI Integration
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxx

# Stripe (optional)
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx

# Search
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=masterKey123

# File uploads (optional)
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name

# Server
PORT=3000
NODE_ENV=development
```

### Required vs Optional

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` | ✅ | PostgreSQL connection |
| `REDIS_URL` | ✅ | Wallet cache & job queue |
| `JWT_SECRET` | ✅ | Generate a long random string |
| `ANTHROPIC_API_KEY` | ❌ | Only if using AI features |
| `STRIPE_SECRET_KEY` | ❌ | Only if using subscriptions |
| `MEILISEARCH_*` | ❌ | Only if using full-text search |
| `CLOUDINARY_URL` | ❌ | Only if using file uploads |
| `PORT` | ❌ | Defaults to 3000 |

---

## 🚨 Troubleshooting

### Docker Services Won't Start

```bash
# Check if ports are in use
lsof -i :5433    # PostgreSQL
lsof -i :6379    # Redis
lsof -i :7700    # MeiliSearch

# If ports are in use, stop the service or use different ports
docker-compose down
docker-compose up -d
```

### Prisma Client Error

```bash
# Regenerate Prisma client
cd apps/api
pnpm prisma:generate

# If migrations are pending
pnpm prisma:migrate
```

### API Won't Start

```bash
# Check if port 3000 is available
lsof -i :3000

# Make sure environment variables are set
cat apps/api/.env

# Ensure Node.js version is 20+
node --version

# Try building first
pnpm build --filter api
```

### "Cannot find module" Errors

```bash
# Reinstall dependencies
rm -rf node_modules apps/api/node_modules
pnpm install

# Clear build cache
rm -rf apps/api/dist apps/api/.turbo

# Rebuild
pnpm build --filter api
```

### Database Connection Refused

```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Check container logs
docker-compose logs postgres

# Verify connection string
echo $DATABASE_URL

# Try connecting directly
psql postgresql://kharchapani:password@localhost:5433/kharchapani
```

---

## 📚 Architecture & Design

### NestJS Module Structure

Each feature has:
- **Controller** — HTTP request handlers
- **Service** — Business logic
- **DTOs** — Request/response validation
- **Module** — Dependency injection setup
- **Tests** — Unit tests for service

```
wallet/
├── wallet.controller.ts
├── wallet.service.ts
├── wallet.service.spec.ts
├── wallet.module.ts
└── dto/
    ├── top-up.dto.ts
    ├── transfer.dto.ts
    └── wallet-response.dto.ts
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **PostgreSQL + Prisma** | Type-safe, migrations, relational data |
| **Redis Cache** | Fast wallet balance queries (30s TTL) |
| **BullMQ Jobs** | Async bill payments with retry logic |
| **Idempotency Keys** | Prevent duplicate transactions on retries |
| **Monorepo** | Shared types, faster builds (Turborepo) |
| **NestJS Modules** | Dependency injection, testability |
| **JWT Auth** | Stateless, 7-day token expiry |

### Wallet System Flow

```
User requests top-up
  ↓
Validate idempotency key (not duplicate)
  ↓
Create transaction record (PENDING)
  ↓
Update wallet balance (atomic)
  ↓
Mark transaction COMPLETED
  ↓
Invalidate cache
  ↓
Return new balance
```

### Bill Payment Flow

```
User marks bill as paid
  ↓
Create PayoutJob (QUEUED)
  ↓
Return immediately to user
  ↓
BullMQ picks up job asynchronously
  ↓
Attempt payment (3 retries on failure)
  ↓
Update job status (COMPLETED/FAILED)
  ↓
User can poll GET /bills/jobs/:jobId for status
```

---

## 🔐 Security

### Authentication & Authorization

- **JWT Tokens** — 7-day expiry, rotatable secret
- **Password Hashing** — bcrypt with salt rounds
- **Role-Based Access** — ADMIN (family management) vs MEMBER (personal operations)
- **Family Isolation** — Users can only access their family's data

### Data Protection

- **Idempotency Keys** — Prevent duplicate transactions
- **Atomic Transactions** — No partial wallet updates
- **Validation** — class-validator on all inputs
- **Type Safety** — TypeScript strict mode

### Best Practices

- ✅ No sensitive data in logs
- ✅ Hashed passwords (bcrypt)
- ✅ JWT stored in secure HTTP-only cookies (frontend)
- ✅ CORS configured for web/mobile origins
- ✅ Input validation on all DTOs

---

## 📊 Project Phases

| Phase | Feature | Status |
|-------|---------|--------|
| **0** | Wallet & Fintech (Redis, BullMQ, async payments) | ✅ Complete |
| 1 | First Run (Health, Swagger) | ✅ Complete |
| 2 | Auth (JWT, register/login) | ✅ Complete |
| 3 | Prisma & Database | ✅ Complete |
| 4 | Core Modules (expenses, bills, budgets) | ✅ Complete |
| 5 | AI Integration (Claude categorization) | 🔲 Next |
| 6 | Search (MeiliSearch full-text) | 🔲 Planned |
| 7 | Reports (monthly/yearly exports) | 🔲 Planned |
| 8 | Stripe Subscriptions | 🔲 Planned |
| 9 | File Uploads (receipt OCR) | 🔲 Planned |
| 10 | Web Dashboard (Next.js) | 🔲 Planned |

---

## 🤝 Contributing

### Development Workflow

1. **Create a feature branch** from `main`
   ```bash
   git checkout -b feat/your-feature-name
   ```

2. **Follow coding standards** (see `CLAUDE.md`)
   - TypeScript strict mode
   - Winston logger (no console.log)
   - class-validator DTOs
   - JWT auth on protected routes

3. **Write tests** for all new service methods
   ```bash
   pnpm --filter api test:watch
   ```

4. **Format & lint before committing**
   ```bash
   pnpm format
   pnpm lint
   ```

5. **Create a pull request** with:
   - Description of changes
   - Tests added/updated
   - Any breaking changes

### Code Standards

```typescript
// ✅ DO: Use service injection & Winston logger
@Injectable()
export class MyService {
  constructor(
    private prisma: PrismaService,
    private logger: Logger,
  ) {}

  async doSomething() {
    this.logger.log('Action started');
    // Implementation
  }
}

// ❌ DON'T: Use console.log
console.log('This is bad');

// ✅ DO: Validate all input with DTOs
export class CreateExpenseDto {
  @IsNumber()
  amount: number;
  
  @IsString()
  description: string;
}

// ✅ DO: Test all service methods
describe('WalletService', () => {
  it('should top up wallet', async () => {
    // Test implementation
  });
});
```

---

## 📖 Additional Documentation

- **`CLAUDE.md`** — Detailed coding standards and conventions
- **`CONTEXT.md`** — Complete architecture and schema documentation
- **`WHAT_TO_DO_NEXT.md`** — Ordered phases and remaining work
- **`WALLET_SETUP.md`** — Wallet system quick-start guide

---

## 📞 Support & Issues

### Getting Help

1. Check existing issues on GitHub
2. Review error messages in API logs
3. Check `.env` configuration
4. Verify Docker services are running
5. Review API docs at `http://localhost:3000/api/docs`

### Common Issues

**Issue:** API won't start
- Solution: Check `REDIS_URL` and `DATABASE_URL` in `.env`

**Issue:** Tests failing
- Solution: Ensure Docker services are running and database migrations are applied

**Issue:** Wallet balance errors
- Solution: Check Redis is running (`docker-compose ps`)

---

## 📄 License

This project is private and proprietary.

---

**Happy tracking!** 💰📊

For the latest updates, check the [Project Status](#project-status) section above.

Last updated: June 27, 2026
