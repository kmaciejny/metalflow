import { Hono } from 'hono';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { marketReports } from '../db/schema/index.js';
import { agentRegistry } from '../agents/index.js';
import type { AgentTask } from '../agents/types.js';

const market = new Hono();

// List market reports
market.get('/reports', async (c) => {
  const frequency = c.req.query('frequency');

  let results = await db
    .select()
    .from(marketReports)
    .orderBy(desc(marketReports.createdAt));

  if (frequency) {
    results = results.filter((r) => r.frequency === frequency);
  }

  return c.json(results);
});

// Get single report
market.get('/reports/:id', async (c) => {
  const id = c.req.param('id');
  const [report] = await db.select().from(marketReports).where(eq(marketReports.id, id));
  if (!report) {
    return c.json({ error: 'Report not found' }, 404);
  }
  return c.json(report);
});

// Generate a new market report
market.post('/reports/generate', async (c) => {
  const body = await c.req.json();
  const { frequency = 'weekly', region } = body as { frequency?: string; region?: string };

  const intelAgent = agentRegistry.intel;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'intel',
    taskType: 'generate-report',
    payload: { frequency, region },
  };

  const result = await intelAgent.handle(task);
  return c.json(result.data, result.success ? 201 : 500);
});

// Price analysis
market.get('/prices', async (c) => {
  const material = c.req.query('material');

  const intelAgent = agentRegistry.intel;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'intel',
    taskType: 'price-analysis',
    payload: { materialName: material },
  };

  const result = await intelAgent.handle(task);
  return c.json(result.data);
});

// Supply-demand summary
market.get('/supply-demand', async (c) => {
  const intelAgent = agentRegistry.intel;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'intel',
    taskType: 'supply-demand-summary',
    payload: {},
  };

  const result = await intelAgent.handle(task);
  return c.json(result.data);
});

export { market };
