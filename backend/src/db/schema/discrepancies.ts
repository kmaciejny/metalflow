import { pgTable, uuid, varchar, numeric, text, timestamp } from 'drizzle-orm/pg-core';
import { discrepancyStatus, discrepancyType } from './enums.js';
import { inventoryItems } from './inventory-items.js';
import { warehouses } from './warehouses.js';

export const discrepancies = pgTable('discrepancies', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  inventoryItemId: uuid('inventory_item_id').references(() => inventoryItems.id),
  type: discrepancyType('type').notNull(),
  materialName: varchar('material_name', { length: 255 }).notNull(),
  expectedQuantity: numeric('expected_quantity', { precision: 14, scale: 4 }),
  actualQuantity: numeric('actual_quantity', { precision: 14, scale: 4 }),
  difference: numeric('difference', { precision: 14, scale: 4 }),
  unit: varchar('unit', { length: 20 }),
  description: text('description').notNull(),
  status: discrepancyStatus('status').default('open').notNull(),
  resolvedBy: uuid('resolved_by'),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
