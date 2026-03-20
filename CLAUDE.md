# MetalFlow — Project Instructions

## Overview

MetalFlow is an AI-native commodities marketplace. Phase 1 wedge: free inventory management SaaS for warehouse operators (sand & gravel). The platform aggregates supply-demand data and enables direct buyer-seller matching with integrated logistics.

## Tech Stack

- **Monorepo**: pnpm workspaces
- **Backend**: Hono 4.x + Node.js 22 + TypeScript
- **Database**: PostgreSQL 16 via Drizzle ORM (postgres.js driver)
- **Queue**: BullMQ + Redis 7 (via ioredis)
- **Frontend**: Next.js 15 (App Router) + Tailwind CSS 4 + shadcn/ui + Zustand
- **Auth**: Supabase Auth (optional, falls back to dev token)
- **AI**: Anthropic Claude API for agent reasoning

## Conventions

- All code in TypeScript, strict mode
- Database schema in `backend/src/db/schema/`
- API routes in `backend/src/routes/`
- Agents in `backend/src/agents/` (all 8 fully implemented)
- Use zod for all input validation
- File naming: kebab-case
- Component naming: PascalCase
- Function naming: camelCase
- Prefer explicit imports over barrel re-exports in application code

## Project Structure

```
metalflow/
├── agents/              # Agent personality definitions (markdown)
├── backend/src/
│   ├── agents/          # Agent runtime code (8 agents)
│   │   ├── orchestrator.ts  # Task dispatch and coordination
│   │   ├── ingest.ts        # CSV upload, email parsing
│   │   ├── recon.ts         # Inventory reconciliation
│   │   ├── match.ts         # Buyer-seller matching
│   │   ├── logistics.ts     # Rate shopping, route optimization
│   │   ├── intel.ts         # Market reports, price analysis
│   │   ├── comply.ts        # Audit trail, compliance checks
│   │   └── success.ts       # Onboarding, health scores
│   ├── db/
│   │   ├── schema/      # 12 tables: users, warehouses, counterparties,
│   │   │                #   inventory_items, trades, shipments, agent_tasks,
│   │   │                #   uploads, discrepancies, market_reports,
│   │   │                #   match_suggestions, billing_plans, subscriptions,
│   │   │                #   audit_log
│   │   ├── seed.ts      # Demo data (4 operators, 5 counterparties, 26 items)
│   │   └── index.ts     # Drizzle client export
│   ├── lib/             # Shared utilities (env validation)
│   ├── middleware/
│   │   ├── supabase-auth.ts   # JWT + dev token auth
│   │   └── error-handler.ts   # Global error handling
│   └── routes/          # 10 route modules
│       ├── auth.ts          # Login, onboarding
│       ├── inventory.ts     # CRUD
│       ├── warehouses.ts    # List/detail
│       ├── uploads.ts       # CSV upload + INGEST agent
│       ├── discrepancies.ts # Alerts CRUD
│       ├── dashboard.ts     # KPI stats
│       ├── market.ts        # Reports, prices, supply-demand
│       ├── matches.ts       # Match suggestions
│       ├── billing.ts       # Plans, subscriptions
│       ├── shipments.ts     # CRUD + rate shop + optimize
│       └── audit.ts         # Audit log + compliance checks
├── frontend/src/
│   ├── app/
│   │   ├── dashboard/       # 8 pages: home, inventory, alerts,
│   │   │                    #   analytics, matches, billing,
│   │   │                    #   shipments, warehouses
│   │   └── onboard/         # 2-step onboarding wizard
│   ├── components/          # React components (ui/, layout/)
│   ├── lib/                 # API client, Supabase client, cn helper
│   └── store/               # 7 Zustand stores
└── docker-compose.yml
```

## Agent Team

8 specialized agents, each defined in `/agents/*.md`:
- **ORCH** — Orchestrator, coordinates all agents
- **INGEST** — CSV parsing, email extraction, column mapping
- **RECON** — Quantity/price mismatch detection, duplicate finding
- **MATCH** — Buyer-seller scoring (geography, history, price)
- **LOGISTICS** — Rate shopping, route optimization, tracking
- **INTEL** — Market reports, price analysis, supply-demand
- **COMPLY** — Audit trail, compliance checks, regulatory monitoring
- **SUCCESS** — Onboarding status, health scoring, usage summaries

## Running Locally

```bash
docker compose up -d        # Start PostgreSQL + Redis
pnpm install                # Install all dependencies
pnpm db:push                # Apply schema to database
pnpm db:seed                # Insert demo data
pnpm dev                    # Start backend (4000) + frontend (3000)
```

## Testing

- Backend: `cd metalflow/backend && npx tsc --noEmit`
- Frontend: `cd metalflow/frontend && npx next build`
- API: `curl http://localhost:4000/api/health`

## API Routes

All protected routes require `Authorization: Bearer metalflow-dev-token` (or Supabase JWT).

| Route | Methods | Description |
|-------|---------|-------------|
| `/api/health` | GET | Database health check |
| `/api/auth/login` | POST | Login (dev stub) |
| `/api/auth/onboard` | POST | Create user + warehouse |
| `/api/inventory` | GET, POST, PATCH, DELETE | Inventory CRUD |
| `/api/warehouses` | GET | Warehouse list/detail |
| `/api/uploads/csv` | POST | CSV upload → INGEST + RECON |
| `/api/discrepancies` | GET, PATCH | Alert management |
| `/api/dashboard/stats` | GET | KPI dashboard data |
| `/api/market/reports` | GET, POST | Market intelligence |
| `/api/market/prices` | GET | Price analysis |
| `/api/market/supply-demand` | GET | Supply vs demand |
| `/api/matches` | GET, POST, PATCH | Match suggestions |
| `/api/billing/plans` | GET | Available plans |
| `/api/billing/subscribe` | POST | Subscribe to plan |
| `/api/shipments` | GET, POST, PATCH | Shipment management |
| `/api/shipments/rate-shop` | POST | Carrier rate quotes |
| `/api/audit` | GET | Audit trail |
| `/api/audit/compliance-check` | POST | Run compliance scan |

## Key Decisions

- Use `postgres` package (postgres.js), NOT `pg` (node-postgres)
- Drizzle import path: `drizzle-orm/postgres-js`
- Auth supports both Supabase JWT and dev token (`Bearer metalflow-dev-token`)
- All agent logic runs synchronously in-process (Phase 1-3); BullMQ queue available for async
- Billing is Stripe-ready with stub (no real charges in dev mode)
