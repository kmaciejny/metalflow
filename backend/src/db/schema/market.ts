import { pgTable, uuid, varchar, numeric, text, jsonb, timestamp, integer } from 'drizzle-orm/pg-core';
import { reportFrequency } from './enums.js';

export const marketReports = pgTable('market_reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  frequency: reportFrequency('frequency').notNull(),
  materialCategory: varchar('material_category', { length: 100 }),
  region: varchar('region', { length: 100 }),
  summary: text('summary').notNull(),
  data: jsonb('data').$type<{
    avgPricePerTon: number;
    priceChange: number;
    totalSupply: number;
    totalDemand: number;
    supplyByMaterial: Record<string, number>;
    demandByRegion: Record<string, number>;
    topMaterials: Array<{ name: string; quantity: number; avgPrice: number }>;
    priceHistory: Array<{ date: string; avgPrice: number }>;
  }>().notNull(),
  periodStart: timestamp('period_start').notNull(),
  periodEnd: timestamp('period_end').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const matchSuggestions = pgTable('match_suggestions', {
  id: uuid('id').primaryKey().defaultRandom(),
  sellerWarehouseId: uuid('seller_warehouse_id').notNull(),
  buyerCounterpartyId: uuid('buyer_counterparty_id').notNull(),
  materialName: varchar('material_name', { length: 255 }).notNull(),
  materialCode: varchar('material_code', { length: 50 }),
  availableQuantity: numeric('available_quantity', { precision: 14, scale: 4 }).notNull(),
  suggestedQuantity: numeric('suggested_quantity', { precision: 14, scale: 4 }).notNull(),
  suggestedPrice: numeric('suggested_price', { precision: 10, scale: 2 }).notNull(),
  unit: varchar('unit', { length: 20 }).notNull(),
  score: integer('score').notNull(), // 0-100 match quality
  reason: text('reason').notNull(),
  status: varchar('status', { length: 20 }).default('pending').notNull(), // pending, accepted, rejected, expired
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const billingPlans = pgTable('billing_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  stripePriceId: varchar('stripe_price_id', { length: 255 }),
  priceMonthly: integer('price_monthly').notNull(), // cents
  features: jsonb('features').$type<string[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  planId: uuid('plan_id').references(() => billingPlans.id).notNull(),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),
  status: varchar('status', { length: 20 }).default('active').notNull(), // active, canceled, past_due
  currentPeriodEnd: timestamp('current_period_end'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
