import type { AgentName } from './types.js';
import { BaseAgent } from './base-agent.js';
import { OrchestratorAgent, setOrchestratorRegistry } from './orchestrator.js';
import { IngestAgent } from './ingest.js';
import { ReconAgent } from './recon.js';
import { MatchAgent } from './match.js';
import { LogisticsAgent } from './logistics.js';
import { IntelAgent } from './intel.js';
import { ComplyAgent } from './comply.js';
import { SuccessAgent } from './success.js';

export const agentRegistry: Record<AgentName, BaseAgent> = {
  orchestrator: new OrchestratorAgent(),
  ingest: new IngestAgent(),
  recon: new ReconAgent(),
  match: new MatchAgent(),
  logistics: new LogisticsAgent(),
  intel: new IntelAgent(),
  comply: new ComplyAgent(),
  success: new SuccessAgent(),
};

// Wire up the orchestrator's reference to the full registry (avoids circular import)
setOrchestratorRegistry(agentRegistry);

export { BaseAgent } from './base-agent.js';
export type { AgentName, AgentTask, AgentResult, AgentConfig } from './types.js';
