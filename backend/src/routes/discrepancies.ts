import { Hono } from 'hono';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { discrepancies } from '../db/schema/index.js';

const discrepancyRoutes = new Hono();

// List all discrepancies
discrepancyRoutes.get('/', async (c) => {
  const warehouseId = c.req.query('warehouse_id');
  const status = c.req.query('status');

  let query = db.select().from(discrepancies).orderBy(desc(discrepancies.createdAt)).$dynamic();

  if (warehouseId) {
    query = query.where(eq(discrepancies.warehouseId, warehouseId));
  }

  const results = await query;

  // Filter by status in JS since chaining .where() replaces previous where
  const filtered = status ? results.filter((d) => d.status === status) : results;

  return c.json(filtered);
});

// Get single discrepancy
discrepancyRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const [item] = await db.select().from(discrepancies).where(eq(discrepancies.id, id));
  if (!item) {
    return c.json({ error: 'Discrepancy not found' }, 404);
  }
  return c.json(item);
});

// Update discrepancy status (acknowledge, resolve, dismiss)
const updateSchema = z.object({
  status: z.enum(['acknowledged', 'resolved', 'dismissed']),
});

discrepancyRoutes.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const updateData: Record<string, unknown> = {
    status: parsed.data.status,
    updatedAt: new Date(),
  };

  if (parsed.data.status === 'resolved' || parsed.data.status === 'dismissed') {
    updateData.resolvedAt = new Date();
  }

  const [item] = await db
    .update(discrepancies)
    .set(updateData)
    .where(eq(discrepancies.id, id))
    .returning();

  if (!item) {
    return c.json({ error: 'Discrepancy not found' }, 404);
  }

  return c.json(item);
});

export { discrepancyRoutes };
