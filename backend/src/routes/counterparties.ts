import { Hono } from 'hono';
import { z } from 'zod';
import { eq, desc, sql, avg, count } from 'drizzle-orm';
import { db } from '../db/index.js';
import { counterparties, counterpartyReviews } from '../db/schema/index.js';

const counterpartyRoutes = new Hono();

// List all counterparties with trust scores
counterpartyRoutes.get('/', async (c) => {
  const results = await db
    .select()
    .from(counterparties)
    .orderBy(desc(sql`COALESCE(${counterparties.trustScore}, '0')`));
  return c.json(results);
});

// Get single counterparty detail
counterpartyRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const [cp] = await db.select().from(counterparties).where(eq(counterparties.id, id));
  if (!cp) return c.json({ error: 'Counterparty not found' }, 404);

  const reviews = await db
    .select()
    .from(counterpartyReviews)
    .where(eq(counterpartyReviews.counterpartyId, id))
    .orderBy(desc(counterpartyReviews.createdAt));

  return c.json({ ...cp, reviews });
});

// Get reviews for a counterparty
counterpartyRoutes.get('/:id/reviews', async (c) => {
  const id = c.req.param('id');
  const reviews = await db
    .select()
    .from(counterpartyReviews)
    .where(eq(counterpartyReviews.counterpartyId, id))
    .orderBy(desc(counterpartyReviews.createdAt));
  return c.json(reviews);
});

// Submit a review
const reviewSchema = z.object({
  tradeId: z.string().uuid().optional(),
  shipmentId: z.string().uuid().optional(),
  reviewerUserId: z.string().uuid().optional(),
  rating: z.number().int().min(1).max(5),
  onTimeDelivery: z.boolean().optional(),
  qualityAccurate: z.boolean().optional(),
  communicationRating: z.number().int().min(1).max(5).optional(),
  notes: z.string().optional(),
});

counterpartyRoutes.post('/:id/reviews', async (c) => {
  const counterpartyId = c.req.param('id');
  const body = await c.req.json();
  const parsed = reviewSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  // Verify counterparty exists
  const [cp] = await db.select().from(counterparties).where(eq(counterparties.id, counterpartyId));
  if (!cp) return c.json({ error: 'Counterparty not found' }, 404);

  const [review] = await db
    .insert(counterpartyReviews)
    .values({ ...parsed.data, counterpartyId })
    .returning();

  // Recalculate trust score
  const [stats] = await db
    .select({
      avgRating: avg(counterpartyReviews.rating),
      reviewCount: count(),
    })
    .from(counterpartyReviews)
    .where(eq(counterpartyReviews.counterpartyId, counterpartyId));

  await db
    .update(counterparties)
    .set({
      trustScore: stats.avgRating?.toString() ?? null,
      totalReviews: stats.reviewCount,
      updatedAt: new Date(),
    })
    .where(eq(counterparties.id, counterpartyId));

  return c.json(review, 201);
});

// Recalculate trust score
counterpartyRoutes.post('/:id/recalculate-trust', async (c) => {
  const counterpartyId = c.req.param('id');

  const [stats] = await db
    .select({
      avgRating: avg(counterpartyReviews.rating),
      reviewCount: count(),
    })
    .from(counterpartyReviews)
    .where(eq(counterpartyReviews.counterpartyId, counterpartyId));

  const [updated] = await db
    .update(counterparties)
    .set({
      trustScore: stats.avgRating?.toString() ?? null,
      totalReviews: stats.reviewCount,
      updatedAt: new Date(),
    })
    .where(eq(counterparties.id, counterpartyId))
    .returning();

  if (!updated) return c.json({ error: 'Counterparty not found' }, 404);

  return c.json({ trustScore: updated.trustScore, totalReviews: updated.totalReviews });
});

export { counterpartyRoutes };
