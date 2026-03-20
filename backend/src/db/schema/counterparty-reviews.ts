import { pgTable, uuid, integer, boolean, text, timestamp } from 'drizzle-orm/pg-core';
import { counterparties } from './counterparties.js';
import { trades } from './trades.js';
import { shipments } from './shipments.js';
import { users } from './users.js';

export const counterpartyReviews = pgTable('counterparty_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  counterpartyId: uuid('counterparty_id').references(() => counterparties.id).notNull(),
  tradeId: uuid('trade_id').references(() => trades.id),
  shipmentId: uuid('shipment_id').references(() => shipments.id),
  reviewerUserId: uuid('reviewer_user_id').references(() => users.id),
  rating: integer('rating').notNull(),
  onTimeDelivery: boolean('on_time_delivery'),
  qualityAccurate: boolean('quality_accurate'),
  communicationRating: integer('communication_rating'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
