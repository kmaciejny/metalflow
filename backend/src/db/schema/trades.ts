import { pgTable, uuid, varchar, numeric, text, timestamp } from 'drizzle-orm/pg-core';
import { unitOfMeasure, tradeStatus } from './enums.js';
import { inventoryItems } from './inventory-items.js';
import { counterparties } from './counterparties.js';

export const trades = pgTable('trades', {
  id: uuid('id').primaryKey().defaultRandom(),
  inventoryItemId: uuid('inventory_item_id').references(() => inventoryItems.id).notNull(),
  counterpartyId: uuid('counterparty_id').references(() => counterparties.id).notNull(),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  unit: unitOfMeasure('unit').notNull(),
  pricePerUnit: numeric('price_per_unit', { precision: 10, scale: 2 }).notNull(),
  totalPrice: numeric('total_price', { precision: 14, scale: 2 }).notNull(),
  status: tradeStatus('status').default('draft').notNull(),
  notes: text('notes'),
  tradedAt: timestamp('traded_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
