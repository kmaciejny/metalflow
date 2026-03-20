# MetalFlow

AI-native commodities supply-demand marketplace. Replaces fragmented sales & trading intermediation with a unified, transparent, network-effects-driven platform.

## Quick Start

```bash
# Start infrastructure
docker compose up -d

# Install dependencies
pnpm install

# Push database schema
pnpm db:push

# Seed demo data
pnpm db:seed

# Start development servers
pnpm dev
```

Backend runs on http://localhost:4000, frontend on http://localhost:3000.

## Architecture

- **Backend**: Hono + TypeScript + Drizzle ORM + PostgreSQL + BullMQ
- **Frontend**: Next.js 15 + Tailwind CSS + shadcn/ui + Zustand
- **Agents**: 8 specialized AI agents orchestrated via BullMQ (see [AGENTS.md](./AGENTS.md))

## Phase 1: Inventory SaaS (Current)

Free inventory management for warehouse operators, starting with sand & gravel. See [ROADMAP.md](./ROADMAP.md) for the full plan.
