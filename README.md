# TruthCall

An open-source (AGPL-3.0), privacy-first caller ID and spam protection platform.

## Architecture

- `apps/api`: Fastify REST API (lookup, community spam reporting, pluggable OTP auth, offline sync, webhooks, API keys)
- `apps/web`: Next.js App Router web portal (reverse lookup, spam reporting, profile & API key dashboard)
- `apps/mobile`: Expo / React Native app with native Android (`CallScreeningService`) and iOS (`CXCallDirectoryProvider`) bridges
- `packages/shared`: E.164 phone normalization, Zod schemas, and reputation scoring math
- `packages/db`: PostgreSQL schema and migrations via Drizzle ORM

## Quick Start

```bash
docker compose up -d postgres redis
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm dev
```
