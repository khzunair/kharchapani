# KharchaPani - AI Household Finance Tracker

## Project Context
KharchaPani is an AI-powered household expense tracker for Pakistani families.
Built as a monorepo with pnpm workspaces and Turborepo.

## Architecture
- apps/api: NestJS backend (TypeScript, Prisma, PostgreSQL)
- apps/web: Next.js 14 dashboard (App Router, Tailwind)
- apps/mobile: React Native Expo app (Week 8)
- packages/shared-types: Shared TypeScript interfaces
- packages/validators: Shared validation schemas
- packages/config: Shared ESLint/TS configs

## Coding Standards
- Use pnpm, never npm or yarn
- All code in TypeScript with strict mode
- Use Winston for logging, NEVER console.log
- Write Jest tests for every new service method
- Use class-validator decorators for all DTOs
- Follow NestJS module pattern: controller -> service -> repository
- Use Prisma for all database operations
- Shared types go in packages/shared-types

## Database
- PostgreSQL with Prisma ORM
- All queries must use proper indexes
- Use transactions for multi-table operations

## Testing
- Jest + Supertest for API integration tests
- Every service method needs a unit test
- Run tests before committing: pnpm run test --filter api
