import { BaseAgent } from './base-agent.js';
import type { AgentName, AgentTask, AgentResult, WorkflowDefinition, WorkflowResult, WorkflowStepResult } from './types.js';
import { db } from '../db/index.js';
import { counterparties } from '../db/schema/index.js';

// Lazy import to avoid circular dependency — agentRegistry is populated at startup
let _registry: Record<AgentName, BaseAgent> | null = null;
function getRegistry(): Record<AgentName, BaseAgent> {
  return _registry!;
}

export function setOrchestratorRegistry(registry: Record<AgentName, BaseAgent>) {
  _registry = registry;
}

// Predefined workflow templates
const WORKFLOW_TEMPLATES: Record<string, (payload: Record<string, unknown>) => WorkflowDefinition> = {
  'full-onboarding': (payload) => ({
    name: 'full-onboarding',
    steps: [
      { stepId: 'ingest', agentName: 'ingest', taskType: 'csv-upload', payload: { uploadId: payload.uploadId, warehouseId: payload.warehouseId, csvContent: payload.csvContent } },
      { stepId: 'recon', agentName: 'recon', taskType: 'reconcile-upload', payload: { warehouseId: payload.warehouseId, uploadId: payload.uploadId }, dependsOn: ['ingest'] },
      { stepId: 'match', agentName: 'match', taskType: 'scan-matches', payload: { warehouseId: payload.warehouseId }, dependsOn: ['recon'] },
    ],
  }),
  'daily-sweep': () => ({
    name: 'daily-sweep',
    steps: [
      { stepId: 'intel', agentName: 'intel', taskType: 'generate-report', payload: {} },
      { stepId: 'comply', agentName: 'comply', taskType: 'compliance-check', payload: {} },
    ],
  }),
};

export class OrchestratorAgent extends BaseAgent {
  name = 'orchestrator' as const;
  description = 'Coordinates all agents, manages task queues, resolves conflicts';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'run-workflow':
        return this.runNamedWorkflow(task);
      case 'health-check':
        return this.healthCheck();
      case 'trust-recalculate-all':
        return this.trustRecalculateAll();
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  private async runNamedWorkflow(task: AgentTask): Promise<AgentResult> {
    const { workflow, ...rest } = task.payload as { workflow: string } & Record<string, unknown>;
    const templateFn = WORKFLOW_TEMPLATES[workflow];

    if (!templateFn) {
      return { success: false, error: `Unknown workflow: ${workflow}. Available: ${Object.keys(WORKFLOW_TEMPLATES).join(', ')}` };
    }

    const definition = templateFn(rest);
    const result = await this.executeWorkflow(definition);
    return { success: result.success, data: result };
  }

  private async executeWorkflow(definition: WorkflowDefinition): Promise<WorkflowResult> {
    const registry = getRegistry();
    const results = new Map<string, AgentResult>();
    const stepResults: WorkflowStepResult[] = [];
    const workflowStart = Date.now();

    // Topological sort: execute steps respecting dependencies
    const executed = new Set<string>();
    const pending = [...definition.steps];

    while (pending.length > 0) {
      // Find a step whose dependencies are all satisfied
      const readyIdx = pending.findIndex((step) =>
        (step.dependsOn ?? []).every((dep) => executed.has(dep))
      );

      if (readyIdx === -1) {
        // Circular dependency or unresolvable
        return {
          workflowName: definition.name,
          steps: stepResults,
          totalDurationMs: Date.now() - workflowStart,
          success: false,
        };
      }

      const step = pending.splice(readyIdx, 1)[0];
      const agent = registry[step.agentName];

      if (!agent) {
        stepResults.push({
          stepId: step.stepId,
          agentName: step.agentName,
          taskType: step.taskType,
          result: { success: false, error: `Agent '${step.agentName}' not found` },
          durationMs: 0,
        });
        return {
          workflowName: definition.name,
          steps: stepResults,
          totalDurationMs: Date.now() - workflowStart,
          success: false,
        };
      }

      // Enrich payload with dependency results
      const enrichedPayload = { ...step.payload };
      for (const depId of step.dependsOn ?? []) {
        enrichedPayload[`result_${depId}`] = results.get(depId);
      }

      const stepStart = Date.now();
      const result = await agent.handle({
        id: crypto.randomUUID(),
        agentName: step.agentName,
        taskType: step.taskType,
        payload: enrichedPayload,
      });

      results.set(step.stepId, result);
      executed.add(step.stepId);
      stepResults.push({
        stepId: step.stepId,
        agentName: step.agentName,
        taskType: step.taskType,
        result,
        durationMs: Date.now() - stepStart,
      });

      // Abort on failure
      if (!result.success) {
        return {
          workflowName: definition.name,
          steps: stepResults,
          totalDurationMs: Date.now() - workflowStart,
          success: false,
        };
      }
    }

    return {
      workflowName: definition.name,
      steps: stepResults,
      totalDurationMs: Date.now() - workflowStart,
      success: true,
    };
  }

  private async healthCheck(): Promise<AgentResult> {
    const registry = getRegistry();
    const agentNames = Object.keys(registry) as AgentName[];
    const statuses: Record<string, { healthy: boolean; description: string }> = {};

    for (const name of agentNames) {
      const agent = registry[name];
      statuses[name] = {
        healthy: !!agent,
        description: agent?.description ?? 'Unknown',
      };
    }

    return {
      success: true,
      data: {
        agentCount: agentNames.length,
        allHealthy: Object.values(statuses).every((s) => s.healthy),
        agents: statuses,
      },
    };
  }

  private async trustRecalculateAll(): Promise<AgentResult> {
    const registry = getRegistry();
    const successAgent = registry.success;

    const allCounterparties = await db.select({ id: counterparties.id }).from(counterparties);
    const results: Array<{ counterpartyId: string; success: boolean }> = [];

    for (const cp of allCounterparties) {
      const result = await successAgent.handle({
        id: crypto.randomUUID(),
        agentName: 'success',
        taskType: 'calculate-trust-score',
        payload: { counterpartyId: cp.id },
      });
      results.push({ counterpartyId: cp.id, success: result.success });
    }

    return {
      success: true,
      data: {
        totalCounterparties: allCounterparties.length,
        recalculated: results.filter((r) => r.success).length,
        failed: results.filter((r) => !r.success).length,
      },
    };
  }
}
