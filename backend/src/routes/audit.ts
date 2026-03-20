import { Hono } from 'hono';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { auditLog } from '../db/schema/index.js';
import { agentRegistry } from '../agents/index.js';
import type { AgentTask } from '../agents/types.js';

const audit = new Hono();

// Get audit log entries
audit.get('/', async (c) => {
  const entityType = c.req.query('entity_type');
  const entityId = c.req.query('entity_id');
  const limit = Number(c.req.query('limit') ?? 50);

  let entries;
  if (entityType && entityId) {
    entries = await db
      .select()
      .from(auditLog)
      .where(sql`${auditLog.entityType} = ${entityType} AND ${auditLog.entityId} = ${entityId}`)
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);
  } else if (entityType) {
    entries = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.entityType, entityType))
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);
  } else {
    entries = await db
      .select()
      .from(auditLog)
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);
  }

  return c.json(entries);
});

// Run compliance check
audit.post('/compliance-check', async (c) => {
  const complyAgent = agentRegistry.comply;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'comply',
    taskType: 'compliance-check',
    payload: {},
  };

  const result = await complyAgent.handle(task);
  return c.json(result.data);
});

export { audit };
