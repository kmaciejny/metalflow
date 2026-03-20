import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { warehouses } from '../db/schema/index.js';

const warehouseRoutes = new Hono();

// List all warehouses
warehouseRoutes.get('/', async (c) => {
  const items = await db.select().from(warehouses);
  return c.json(items);
});

// Get single warehouse
warehouseRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const [item] = await db.select().from(warehouses).where(eq(warehouses.id, id));

  if (!item) {
    return c.json({ error: 'Warehouse not found' }, 404);
  }

  return c.json(item);
});

export { warehouseRoutes };
