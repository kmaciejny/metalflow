# MetalFlow Agent Team

8 specialized AI agents that power the MetalFlow platform. Each agent has a defined personality, mission, and success metrics.

## Agent Overview

| Agent | Codename | Role | Status |
|-------|----------|------|--------|
| [Orchestrator](./agents/ORCH.md) | ORCH | Coordinates all agents, manages task queues | Stub |
| [Data Ingestion](./agents/INGEST.md) | INGEST | Normalizes data from any source into canonical schema | Stub |
| [Reconciliation](./agents/RECON.md) | RECON | Cross-references inventory, flags mismatches | Stub |
| [Matching Engine](./agents/MATCH.md) | MATCH | Identifies optimal buyer-seller matches | Stub |
| [Logistics](./agents/LOGISTICS.md) | LOGISTICS | Freight integration, route optimization | Stub |
| [Market Intelligence](./agents/INTEL.md) | INTEL | Aggregates data, generates market insights | Stub |
| [Compliance](./agents/COMPLY.md) | COMPLY | Regulatory monitoring, audit trail | Stub |
| [Customer Success](./agents/SUCCESS.md) | SUCCESS | Onboarding, support, relationship management | Stub |

## Architecture

Agents communicate via BullMQ job queues backed by Redis. The Orchestrator dispatches tasks to specialized agents and handles coordination. Each agent extends a `BaseAgent` class with a standardized `handle()` / `execute()` interface.

## Phase 0 Status

All agents are stubs that log their intended actions and return placeholder results. Real LLM integration (Claude API) begins in Phase 1.
