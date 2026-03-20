import { Hono } from 'hono';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { shipments, warehouses, counterparties } from '../db/schema/index.js';
import { agentRegistry } from '../agents/index.js';
import type { AgentTask } from '../agents/types.js';

const shipmentRoutes = new Hono();

// List all shipments
shipmentRoutes.get('/', async (c) => {
  const warehouseId = c.req.query('warehouse_id');
  const status = c.req.query('status');

  const results = await db
    .select({
      shipment: shipments,
      warehouse: {
        id: warehouses.id,
        name: warehouses.name,
        city: warehouses.city,
        state: warehouses.state,
      },
      counterparty: {
        id: counterparties.id,
        name: counterparties.name,
        addressCity: counterparties.addressCity,
        addressState: counterparties.addressState,
      },
    })
    .from(shipments)
    .leftJoin(warehouses, eq(shipments.warehouseId, warehouses.id))
    .leftJoin(counterparties, eq(shipments.counterpartyId, counterparties.id))
    .orderBy(desc(shipments.createdAt));

  let filtered = results;
  if (warehouseId) filtered = filtered.filter((r) => r.shipment.warehouseId === warehouseId);
  if (status) filtered = filtered.filter((r) => r.shipment.status === status);

  return c.json(filtered);
});

// Get single shipment with tracking
shipmentRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');

  const logisticsAgent = agentRegistry.logistics;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'logistics',
    taskType: 'track-shipment',
    payload: { shipmentId: id },
  };

  const result = await logisticsAgent.handle(task);
  if (!result.success) {
    return c.json({ error: result.error }, 404);
  }

  return c.json(result.data);
});

// Create shipment
const createSchema = z.object({
  warehouseId: z.string().uuid(),
  counterpartyId: z.string().uuid().optional(),
  tradeId: z.string().uuid().optional(),
  materialName: z.string().min(1),
  quantity: z.string(),
  unit: z.enum(['ton', 'cubic_yard', 'pound', 'each']),
  carrierName: z.string().optional(),
  scheduledAt: z.string().optional(),
});

shipmentRoutes.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const [shipment] = await db
    .insert(shipments)
    .values({
      ...parsed.data,
      scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
    })
    .returning();

  // Audit the creation
  const complyAgent = agentRegistry.comply;
  await complyAgent.handle({
    id: crypto.randomUUID(),
    agentName: 'comply',
    taskType: 'audit-shipment',
    payload: { shipmentId: shipment.id, action: 'created' },
  });

  return c.json(shipment, 201);
});

// Update shipment status
const updateSchema = z.object({
  status: z.enum(['pending', 'loading', 'in_transit', 'delivered', 'cancelled']).optional(),
  carrierName: z.string().optional(),
  truckId: z.string().optional(),
  scheduledAt: z.string().optional(),
});

shipmentRoutes.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  // Get current state for audit
  const [current] = await db.select().from(shipments).where(eq(shipments.id, id));
  if (!current) return c.json({ error: 'Shipment not found' }, 404);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  const changes: Record<string, { from: unknown; to: unknown }> = {};

  if (parsed.data.status) {
    changes.status = { from: current.status, to: parsed.data.status };
    updateData.status = parsed.data.status;
    if (parsed.data.status === 'loading') updateData.loadedAt = new Date();
    if (parsed.data.status === 'delivered') updateData.deliveredAt = new Date();
  }
  if (parsed.data.carrierName) {
    updateData.carrierName = parsed.data.carrierName;
  }
  if (parsed.data.truckId) {
    updateData.truckId = parsed.data.truckId;
  }
  if (parsed.data.scheduledAt) {
    updateData.scheduledAt = new Date(parsed.data.scheduledAt);
  }

  const [updated] = await db
    .update(shipments)
    .set(updateData)
    .where(eq(shipments.id, id))
    .returning();

  // Audit the change
  const complyAgent = agentRegistry.comply;
  await complyAgent.handle({
    id: crypto.randomUUID(),
    agentName: 'comply',
    taskType: 'audit-shipment',
    payload: { shipmentId: id, action: 'status_changed', changes },
  });

  return c.json(updated);
});

// Rate shop for a route
shipmentRoutes.post('/rate-shop', async (c) => {
  const body = await c.req.json();
  const { originCity, destinationCity, quantity, unit } = body;

  const logisticsAgent = agentRegistry.logistics;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'logistics',
    taskType: 'rate-shop',
    payload: { originCity, destinationCity, quantity: Number(quantity), unit },
  };

  const result = await logisticsAgent.handle(task);
  return c.json(result.data);
});

// Route optimization
shipmentRoutes.post('/optimize', async (c) => {
  const body = await c.req.json();
  const { warehouseId } = body;

  const logisticsAgent = agentRegistry.logistics;
  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'logistics',
    taskType: 'optimize-route',
    payload: { warehouseId },
  };

  const result = await logisticsAgent.handle(task);
  return c.json(result.data);
});

export { shipmentRoutes };
