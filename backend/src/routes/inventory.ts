import { Hono } from 'hono';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { inventoryItems } from '../db/schema/index.js';

const inventory = new Hono();

// List all inventory items (optional warehouse_id filter)
inventory.get('/', async (c) => {
  const warehouseId = c.req.query('warehouse_id');

  const items = warehouseId
    ? await db.select().from(inventoryItems).where(eq(inventoryItems.warehouseId, warehouseId))
    : await db.select().from(inventoryItems);

  return c.json(items);
});

// Get single inventory item
inventory.get('/:id', async (c) => {
  const id = c.req.param('id');
  const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id));

  if (!item) {
    return c.json({ error: 'Item not found' }, 404);
  }

  return c.json(item);
});

// Create inventory item
const createSchema = z.object({
  warehouseId: z.string().uuid(),
  materialName: z.string().min(1).max(255),
  materialCode: z.string().max(50).optional(),
  description: z.string().optional(),
  quantity: z.string(),
  unit: z.enum(['ton', 'cubic_yard', 'pound', 'each']),
  pricePerUnit: z.string().optional(),
  status: z.enum(['available', 'reserved', 'sold', 'in_transit']).default('available'),
  locationInYard: z.string().max(100).optional(),
  materialCategory: z.enum(['sand_gravel', 'limestone', 'steel', 'aluminum', 'copper', 'other']).default('sand_gravel'),
});

inventory.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const [item] = await db.insert(inventoryItems).values(parsed.data).returning();
  return c.json(item, 201);
});

// Update inventory item
const updateSchema = z.object({
  materialName: z.string().min(1).max(255).optional(),
  materialCode: z.string().max(50).optional(),
  description: z.string().optional(),
  quantity: z.string().optional(),
  unit: z.enum(['ton', 'cubic_yard', 'pound', 'each']).optional(),
  pricePerUnit: z.string().optional(),
  status: z.enum(['available', 'reserved', 'sold', 'in_transit']).optional(),
  locationInYard: z.string().max(100).optional(),
  materialCategory: z.enum(['sand_gravel', 'limestone', 'steel', 'aluminum', 'copper', 'other']).optional(),
});

inventory.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const [item] = await db
    .update(inventoryItems)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(inventoryItems.id, id))
    .returning();

  if (!item) {
    return c.json({ error: 'Item not found' }, 404);
  }

  return c.json(item);
});

// Delete inventory item
inventory.delete('/:id', async (c) => {
  const id = c.req.param('id');
  const [item] = await db.delete(inventoryItems).where(eq(inventoryItems.id, id)).returning();

  if (!item) {
    return c.json({ error: 'Item not found' }, 404);
  }

  return c.json({ deleted: true });
});

export { inventory };
