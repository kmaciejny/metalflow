import { Hono } from 'hono';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, warehouses } from '../db/schema/index.js';

const auth = new Hono();

// Placeholder login — returns a hardcoded dev token
auth.post('/login', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const { email } = body as { email?: string };

  if (email) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (user) {
      return c.json({
        token: 'metalflow-dev-token',
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
      });
    }
  }

  return c.json({
    token: 'metalflow-dev-token',
    message: 'Dev mode: authentication is a placeholder',
  });
});

// Get current user (stub)
auth.get('/me', async (c) => {
  return c.json({
    id: '00000000-0000-0000-0000-000000000000',
    email: 'operator@cumberland-agg.com',
    name: 'Jake Cumberland',
    role: 'operator',
  });
});

// Onboarding: register new user + warehouse
const onboardSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  companyName: z.string().min(1).max(255),
  warehouseName: z.string().min(1).max(255),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(2),
  zip: z.string().min(5).max(10),
  addressLine1: z.string().max(255).optional(),
  capacityTons: z.number().positive().optional(),
});

auth.post('/onboard', async (c) => {
  const body = await c.req.json();
  const parsed = onboardSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const data = parsed.data;

  // Check if email already exists
  const [existing] = await db.select().from(users).where(eq(users.email, data.email));
  if (existing) {
    return c.json({ error: 'An account with this email already exists' }, 409);
  }

  // Create user
  const [user] = await db
    .insert(users)
    .values({
      email: data.email,
      name: data.name,
      role: 'operator',
    })
    .returning();

  // Create warehouse
  const [warehouse] = await db
    .insert(warehouses)
    .values({
      name: data.warehouseName,
      city: data.city,
      state: data.state.toUpperCase(),
      zip: data.zip,
      addressLine1: data.addressLine1 ?? null,
      capacityTons: data.capacityTons?.toString() ?? null,
      ownerId: user.id,
    })
    .returning();

  return c.json({
    token: 'metalflow-dev-token',
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    warehouse: { id: warehouse.id, name: warehouse.name, city: warehouse.city, state: warehouse.state },
    message: 'Welcome to MetalFlow! Your account and warehouse have been set up.',
  }, 201);
});

export { auth };
