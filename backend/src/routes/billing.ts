import { Hono } from 'hono';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { billingPlans, subscriptions } from '../db/schema/index.js';

const billing = new Hono();

// List available plans
billing.get('/plans', async (c) => {
  const plans = await db.select().from(billingPlans);

  // If no plans exist, return default plans (seeded on first call)
  if (plans.length === 0) {
    const defaults = await db
      .insert(billingPlans)
      .values([
        {
          name: 'Free',
          priceMonthly: 0,
          features: [
            'Inventory management',
            'CSV upload',
            'Basic reconciliation',
            'Up to 1 warehouse',
          ],
        },
        {
          name: 'Pro',
          priceMonthly: 4900, // $49/mo
          features: [
            'Everything in Free',
            'Unlimited warehouses',
            'Market intelligence reports',
            'Match suggestions',
            'Priority support',
          ],
        },
        {
          name: 'Enterprise',
          priceMonthly: 19900, // $199/mo
          features: [
            'Everything in Pro',
            'API access',
            'Custom reports',
            'Dedicated account manager',
            'SLA guarantee',
            'Stripe billing integration',
          ],
        },
      ])
      .returning();

    return c.json(defaults);
  }

  return c.json(plans);
});

// Get current user subscription
billing.get('/subscription', async (c) => {
  // In production, get userId from auth middleware
  const userId = '00000000-0000-0000-0000-000000000000';

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId));

  if (!sub) {
    // Return free tier by default
    const [freePlan] = await db
      .select()
      .from(billingPlans)
      .where(eq(billingPlans.name, 'Free'));

    return c.json({
      plan: freePlan ?? { name: 'Free', priceMonthly: 0 },
      status: 'active',
    });
  }

  const [plan] = await db
    .select()
    .from(billingPlans)
    .where(eq(billingPlans.id, sub.planId));

  return c.json({ ...sub, plan });
});

// Subscribe to a plan (Stripe checkout stub)
const subscribeSchema = z.object({
  planId: z.string().uuid(),
});

billing.post('/subscribe', async (c) => {
  const body = await c.req.json();
  const parsed = subscribeSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const [plan] = await db
    .select()
    .from(billingPlans)
    .where(eq(billingPlans.id, parsed.data.planId));

  if (!plan) {
    return c.json({ error: 'Plan not found' }, 404);
  }

  // In production, this would create a Stripe checkout session
  // For now, create a subscription record directly
  const userId = '00000000-0000-0000-0000-000000000000';

  // Upsert subscription
  const existing = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId));

  let sub;
  if (existing.length > 0) {
    [sub] = await db
      .update(subscriptions)
      .set({
        planId: plan.id,
        status: 'active',
        updatedAt: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      })
      .where(eq(subscriptions.userId, userId))
      .returning();
  } else {
    [sub] = await db
      .insert(subscriptions)
      .values({
        userId,
        planId: plan.id,
        status: 'active',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      })
      .returning();
  }

  return c.json({
    subscription: sub,
    plan,
    message: plan.priceMonthly > 0
      ? 'Subscription created (Stripe integration pending — no charge in dev mode)'
      : 'Free plan activated',
    // In production: checkoutUrl: stripeSession.url
  }, 201);
});

export { billing };
