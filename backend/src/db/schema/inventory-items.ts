import { pgTable, uuid, varchar, numeric, text, timestamp } from 'drizzle-orm/pg-core';
import { unitOfMeasure, inventoryStatus, materialCategory } from './enums.js';
import { warehouses } from './warehouses.js';

export const inventoryItems = pgTable('inventory_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  materialName: varchar('material_name', { length: 255 }).notNull(),
  materialCode: varchar('material_code', { length: 50 }),
  description: text('description'),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  unit: unitOfMeasure('unit').notNull(),
  pricePerUnit: numeric('price_per_unit', { precision: 10, scale: 2 }),
  status: inventoryStatus('status').default('available').notNull(),
  materialCategory: materialCategory('material_category').default('sand_gravel').notNull(),
  locationInYard: varchar('location_in_yard', { length: 100 }),
  lastCountedAt: timestamp('last_counted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
