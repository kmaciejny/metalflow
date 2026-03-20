import { Hono } from 'hono';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { matchSuggestions } from '../db/schema/index.js';
import { agentRegistry } from '../agents/index.js';
import type { AgentTask } from '../agents/types.js';

const matches = new Hono();

// List match suggestions
matches.get('/', async (c) => {
  const status = c.req.query('status');

  let results = await db
    .select()
    .from(matchSuggestions)
    .orderBy(desc(matchSuggestions.score));

  if (status) {
    results = results.filter((m) => m.status === status);
  }

  return c.json(results);
});

// Get single match
matches.get('/:id', async (c) => {
  const id = c.req.param('id');
  const [match] = await db.select().from(matchSuggestions).where(eq(matchSuggestions.id, id));
  if (!match) {
    return c.json({ error: 'Match not found' }, 404);
  }
  return c.json(match);
});

// Run match scan
matches.post('/scan', async (c) => {
  const matchAgent = agentRegistry.match;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'match',
    taskType: 'scan-matches',
    payload: {},
  };

  const result = await matchAgent.handle(task);
  return c.json(result.data, result.success ? 201 : 500);
});

// Update match status (accept/reject)
const updateSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
});

matches.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const [match] = await db
    .update(matchSuggestions)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(matchSuggestions.id, id))
    .returning();

  if (!match) {
    return c.json({ error: 'Match not found' }, 404);
  }

  return c.json(match);
});

export { matches };
