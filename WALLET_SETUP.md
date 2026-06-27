# Wallet & Fintech System Setup Guide

## What Was Implemented

A complete wallet + fintech system with:
- **Redis caching** for wallet balances (30-second TTL)
- **Double-entry bookkeeping** for transactions
- **Atomic PostgreSQL transactions** for wallet operations
- **Idempotency keys** on all mutations (prevents duplicate charges)
- **BullMQ queue** for async bill payment processing with 3-attempt retry logic
- **Auto-created wallets** when families are created

## Quick Start

### 1. Start Docker Services

```bash
docker compose up -d postgres redis meilisearch
```

Services are now available at:
- PostgreSQL: localhost:5432
- Redis: localhost:6379
- MeiliSearch: localhost:7700

### 2. Run Prisma Migration

```bash
cd apps/api
npx prisma migrate dev --name add-wallet-system
npx prisma generate
```

This creates:
- `Wallet` table (one per family)
- `Transaction` ledger (double-entry bookkeeping)
- `PayoutJob` table (tracks async bill payment processing)
- Three enums: `TransactionType`, `TransactionStatus`, `JobStatus`

### 3. Start the API

```bash
pnpm dev --filter api
```

API is now at `http://localhost:3000`
Swagger docs at `http://localhost:3000/api/docs`

## API Endpoints

### Wallet Endpoints

**GET /api/v1/wallet**
- Get current wallet balance (cached 30s)
- Returns: `{ id, balance, currency, familyId, createdAt, updatedAt }`

**POST /api/v1/wallet/top-up**
- Add funds to wallet
- Body: `{ amount: "1000.50", idempotencyKey: "top-up-1" }`
- Returns: Updated wallet

**POST /api/v1/wallet/transfer**
- Transfer to another family wallet
- Body: `{ toFamilyId: "fam2", amount: "500.00", idempotencyKey: "transfer-1" }`
- Returns: `{ fromBalance, toBalance }`

**GET /api/v1/wallet/transactions**
- List transactions (paginated)
- Query: `?page=1&limit=20&type=TOP_UP&startDate=2026-01-01&endDate=2026-12-31`
- Returns: Paginated transaction list with total count

### Bills + Queue Endpoints (Updated)

**PATCH /api/v1/bills/:id/pay**
- Mark bill as paid AND queue payment processing
- Returns: `{ message: "Bill marked paid, payment queued", jobId }`

**GET /api/v1/bills/jobs/:jobId**
- Check bill payment job status
- Returns: `{ id, billId, amount, status, attempts, error, processedAt }`

## Key Concepts

### Idempotency Keys

Every wallet mutation (top-up, transfer, expense deduction) requires a **unique idempotency key**:

```bash
# Top-up: top-up-{uuid}
# Transfer: transfer-{uuid}
# Expense: expense-{expenseId}
# Bill payment: bill-payment-{billId}-{jobId}
```

If the same key is submitted twice, the second request returns 409 Conflict (not processed).

### Double-Entry Bookkeeping

When family A transfers to family B:
- Transaction 1: FROM wallet A → TO wallet B (type: TRANSFER, familyId: A)
- Transaction 2: FROM wallet A → TO wallet B (type: TRANSFER, familyId: B)

Both records exist for audit trail integrity.

### Async Bill Payments

1. Client calls `PATCH /bills/:id/pay`
2. Bill is marked paid immediately
3. PayoutJob is created (status: QUEUED)
4. Returns jobId immediately (async)
5. Worker picks up job from BullMQ queue
6. Deducts from wallet asynchronously
7. Retries up to 3 times on failure
8. Client polls `GET /bills/jobs/:jobId` to check status

## Testing

Run all tests:

```bash
cd apps/api
pnpm test
```

Includes:
- 9 wallet unit tests (service.spec.ts)
- 5 wallet integration tests (controller.spec.ts)
- 3 queue unit tests (queue.service.spec.ts)
- 94 existing tests (all still passing)

**Total: 111 tests, 0 failures**

## Database Schema

### Wallet
```sql
id (UUID) | balance (Decimal 12,2) | currency (string) | familyId (UUID, unique) | createdAt | updatedAt
```

### Transaction
```sql
id | type (TOP_UP|EXPENSE_DEDUCTION|TRANSFER|BILL_PAYMENT|REFUND)
amount (Decimal) | description | fromWalletId | toWalletId | idempotencyKey (unique)
status (PENDING|COMPLETED|FAILED|REVERSED) | metadata (JSON) | familyId | userId | createdAt

Indexes: (familyId, createdAt), (idempotencyKey), (fromWalletId), (toWalletId)
```

### PayoutJob
```sql
id | billId | amount (Decimal) | status (QUEUED|PROCESSING|COMPLETED|FAILED|RETRYING)
attempts | maxAttempts (default 3) | error | processedAt | familyId | createdAt

Indexes: (familyId), (status)
```

## Environment Variables

Update `apps/api/.env`:

```env
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379
```

Already set in `.env.example` and `.env`.

## Architecture Notes

- **Cache Module**: Global @Inject(CacheService) available everywhere
- **Wallet Service**: Exported from WalletModule, auto-injected in FamiliesService
- **Queue Module**: BullMQ with Redis connection, auto-retry logic built in
- **Error Handling**: All wallet ops are atomic (PostgreSQL $transaction), all cache ops are safe (errors logged, not thrown)
- **Logging**: All wallet/queue ops logged via Winston (no console.log)

## What's Next

- **Phase 5**: AI expense categorization (Claude API integration)
- **Phase 6**: Full-text search (MeiliSearch integration)
- **Phase 7**: Monthly/yearly reports
- **Phase 8**: Stripe subscriptions
- **Phase 9**: File uploads (Cloudinary)
- **Phase 10**: Web dashboard (Next.js)

## Build Status

```
✅ 0 TypeScript errors
✅ Clean build: nest build succeeds
✅ 111 tests passing
✅ All existing tests still pass
✅ Swagger docs generated
```

Run `pnpm build` anytime to verify.
