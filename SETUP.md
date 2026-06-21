# KharchaPani — Setup Guide

## Prerequisites

- **Node.js** 20+
- **pnpm** 9+ — `npm install -g pnpm`
- **Docker Desktop** — running (for PostgreSQL + MeiliSearch)

---

## 1. Clone and install

```bash
git clone <repo-url> kharchapani
cd kharchapani
pnpm install
```

---

## 2. Set up environment variables

```bash
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env` and fill in:

```env
DATABASE_URL=postgresql://kharchapani:password@localhost:5432/kharchapani
JWT_SECRET=your-random-secret-here        # generate with: openssl rand -hex 32
STRIPE_SECRET_KEY=sk_test_...             # from Stripe dashboard (optional for now)
ANTHROPIC_API_KEY=sk-ant-...              # from console.anthropic.com (optional for now)
MEILISEARCH_HOST=http://localhost:7700
MEILISEARCH_API_KEY=masterKey123
CLOUDINARY_URL=cloudinary://...           # from Cloudinary dashboard (optional for now)
PORT=3000
```

**Minimum required:** `DATABASE_URL` and `JWT_SECRET`. Other keys are needed only for their respective features.

---

## 3. Start databases

```bash
docker compose up -d postgres meilisearch
```

Wait a few seconds for PostgreSQL to be ready, then verify:

```bash
docker compose ps
# postgres and meilisearch should show "running"
```

---

## 4. Run database migration

```bash
cd apps/api
pnpm prisma:generate    # generates the Prisma client
pnpm prisma:migrate     # creates all tables (enter "init" when prompted for migration name)
```

---

## 5. Seed default categories

```bash
pnpm prisma db seed
# Seeded 13 categories: Electricity, Gas, Internet, Phone, Grocery, ...
```

---

## 6. Start the API

```bash
# From repo root:
pnpm dev --filter api

# Or from apps/api:
pnpm dev
```

Verify it's working:

- Health: http://localhost:3000/api/v1/health → `{ "status": "ok", "timestamp": "..." }`
- Swagger: http://localhost:3000/api/docs

---

## 7. Start the web dashboard

```bash
pnpm dev --filter web
```

Open http://localhost:3001 (or the port shown in terminal).

---

## 8. Run tests

```bash
# Unit tests for the API:
pnpm test --filter api

# Watch mode:
pnpm --filter api test:watch
```

---

## Troubleshooting

**`Cannot connect to database`**
- Check Docker is running: `docker compose ps`
- Check `DATABASE_URL` in `apps/api/.env` matches the docker-compose credentials
- PostgreSQL needs a few seconds to initialize on first start

**`JWT_SECRET is required` or similar**
- Make sure `apps/api/.env` exists and has `JWT_SECRET` set

**`prisma generate` fails**
- Make sure you're in `apps/api/` (the directory with `prisma.config.ts`)
- Or run from root: `pnpm --filter api exec prisma generate`

**`pnpm install` fails with workspace errors**
- Make sure you're using pnpm, not npm or yarn
- Run `pnpm install` from the repo root (not from inside `apps/api`)

**Port 3000 already in use**
- Change `PORT=3001` in `apps/api/.env`
- Or kill the conflicting process: `npx kill-port 3000`
