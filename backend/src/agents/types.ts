export type AgentName =
  | 'orchestrator'
  | 'ingest'
  | 'recon'
  | 'match'
  | 'logistics'
  | 'intel'
  | 'comply'
  | 'success';

export interface AgentTask {
  id: string;
  agentName: AgentName;
  taskType: string;
  payload: Record<string, unknown>;
}

export interface AgentResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

export interface AgentConfig {
  name: AgentName;
  description: string;
}

export interface WorkflowStep {
  stepId: string;
  agentName: AgentName;
  taskType: string;
  payload: Record<string, unknown>;
  dependsOn?: string[];
}

export interface WorkflowDefinition {
  name: string;
  steps: WorkflowStep[];
}

export interface WorkflowStepResult {
  stepId: string;
  agentName: AgentName;
  taskType: string;
  result: AgentResult;
  durationMs: number;
}

export interface WorkflowResult {
  workflowName: string;
  steps: WorkflowStepResult[];
  totalDurationMs: number;
  success: boolean;
}
