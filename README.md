# KharchaPani — AI-Powered Household Finance Tracker

An AI-powered expense tracker built for Pakistani families — track bills, budgets, and spending in English and Urdu.

## Tech Stack

| Layer | Technology |
|---|---|
| API | NestJS 11, Prisma 7, PostgreSQL 16 |
| Web | Next.js 14, Tailwind CSS |
| AI | Claude (Anthropic) |
| Search | MeiliSearch |
| Payments | Stripe |
| Auth | JWT |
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

# 2. Start databases
docker-compose up -d postgres meilisearch

# 3. Copy and fill env files
cp apps/api/.env.example apps/api/.env

# 4. Run database migrations
cd apps/api && pnpm prisma migrate dev

# 5. Seed default categories
cd apps/api && pnpm prisma db seed

# 6. Start development servers
pnpm dev
```

## Individual App Commands

```bash
# API only
pnpm dev --filter api

# Web only
pnpm dev --filter web

# Build all
pnpm build
```

## API Docs

Once the API is running, visit: `http://localhost:3001/api/docs`

## Environment Variables

See `apps/api/.env.example` for required variables.
