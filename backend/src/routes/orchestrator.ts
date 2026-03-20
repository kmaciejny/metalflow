import { Hono } from 'hono';
import { z } from 'zod';
import { agentRegistry } from '../agents/index.js';
import type { AgentTask } from '../agents/types.js';

const orchestrator = new Hono();

const workflowSchema = z.object({
  workflow: z.enum(['full-onboarding', 'daily-sweep']),
  uploadId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  csvContent: z.string().optional(),
});

// Run a named workflow
orchestrator.post('/workflow', async (c) => {
  const body = await c.req.json();
  const parsed = workflowSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'orchestrator',
    taskType: 'run-workflow',
    payload: parsed.data,
  };

  const result = await agentRegistry.orchestrator.handle(task);
  return c.json(result, result.success ? 200 : 500);
});

// Health check — get all agent statuses
orchestrator.get('/status', async (c) => {
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'orchestrator',
    taskType: 'health-check',
    payload: {},
  };

  const result = await agentRegistry.orchestrator.handle(task);
  return c.json(result);
});

// Recalculate all trust scores
orchestrator.post('/trust-recalculate', async (c) => {
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'orchestrator',
    taskType: 'trust-recalculate-all',
    payload: {},
  };

  const result = await agentRegistry.orchestrator.handle(task);
  return c.json(result);
});

export { orchestrator };
