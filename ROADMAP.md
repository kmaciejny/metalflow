# MetalFlow Roadmap

## Phase 0: Scaffold (Complete)
- [x] Monorepo setup (pnpm workspaces)
- [x] Docker Compose (PostgreSQL + Redis)
- [x] Database schema (Drizzle ORM)
- [x] Seed data (sand & gravel, New Johnsonville TN)
- [x] Backend API (Hono, inventory CRUD)
- [x] Agent stubs (8 agents with BullMQ queue)
- [x] Frontend shell (Next.js 15, dashboard, inventory table)
- [x] CI pipeline (GitHub Actions)

## Phase 1: Inventory SaaS — The Wedge (Complete)
- [x] INGEST agent: CSV upload + email parsing
- [x] RECON agent: cross-reference counterparty inventory
- [x] Full inventory dashboard with upload interface
- [x] Discrepancy alerts UI
- [x] Customer onboarding flow
- [x] Real authentication (Supabase Auth)
- [x] Production deployment config (Vercel + Supabase + Railway)

## Phase 2: Data Intelligence (Current)
- [x] INTEL agent: anonymized data aggregation
- [x] Market insight reports (weekly supply-demand)
- [x] Analytics dashboard for traders
- [x] Stripe billing (SaaS + data subscriptions)
- [x] MATCH agent: basic supply-demand suggestions
- [x] Expand to 3+ warehouse operators (4 operators, 5 counterparties)

## Phase 3: Logistics Integration (Complete)
- [x] LOGISTICS agent: rate shopping, route optimization, shipment tracking
- [x] Shipment scheduling and tracking UI with status progression
- [x] Route optimization engine with consolidation detection
- [x] COMPLY agent: transaction monitoring, compliance checks, audit trail
- [x] Audit log table and API

## Phase 4: Network Effects (Current)
- [x] SUCCESS agent: onboarding tracking, health scoring, usage summaries
- [x] Warehouses management page
- [x] Full project documentation (CLAUDE.md, API reference)
- [ ] Reputation/trust system
- [ ] Always-on agents (Slack/email support)
- [ ] Expand to metals (steel, aluminum)
- [ ] Geographic expansion
