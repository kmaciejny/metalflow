import { pgTable, uuid, varchar, numeric, timestamp } from 'drizzle-orm/pg-core';
import { unitOfMeasure, shipmentStatus } from './enums.js';
import { trades } from './trades.js';
import { warehouses } from './warehouses.js';
import { counterparties } from './counterparties.js';

export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  tradeId: uuid('trade_id').references(() => trades.id),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  counterpartyId: uuid('counterparty_id').references(() => counterparties.id),
  materialName: varchar('material_name', { length: 255 }).notNull(),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  unit: unitOfMeasure('unit').notNull(),
  status: shipmentStatus('status').default('pending').notNull(),
  carrierName: varchar('carrier_name', { length: 255 }),
  truckId: varchar('truck_id', { length: 50 }),
  scheduledAt: timestamp('scheduled_at'),
  loadedAt: timestamp('loaded_at'),
  deliveredAt: timestamp('delivered_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
