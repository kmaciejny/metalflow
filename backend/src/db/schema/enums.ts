import { pgEnum } from 'drizzle-orm/pg-core';

export const unitOfMeasure = pgEnum('unit_of_measure', [
  'ton',
  'cubic_yard',
  'pound',
  'each',
]);

export const inventoryStatus = pgEnum('inventory_status', [
  'available',
  'reserved',
  'sold',
  'in_transit',
]);

export const shipmentStatus = pgEnum('shipment_status', [
  'pending',
  'loading',
  'in_transit',
  'delivered',
  'cancelled',
]);

export const tradeStatus = pgEnum('trade_status', [
  'draft',
  'pending',
  'confirmed',
  'fulfilled',
  'cancelled',
]);

export const counterpartyType = pgEnum('counterparty_type', [
  'buyer',
  'seller',
  'both',
]);

export const agentTaskStatus = pgEnum('agent_task_status', [
  'queued',
  'running',
  'completed',
  'failed',
]);

export const userRole = pgEnum('user_role', [
  'admin',
  'operator',
  'viewer',
]);

export const uploadStatus = pgEnum('upload_status', [
  'pending',
  'processing',
  'completed',
  'failed',
]);

export const discrepancyStatus = pgEnum('discrepancy_status', [
  'open',
  'acknowledged',
  'resolved',
  'dismissed',
]);

export const discrepancyType = pgEnum('discrepancy_type', [
  'quantity_mismatch',
  'missing_item',
  'extra_item',
  'price_mismatch',
]);

export const reportFrequency = pgEnum('report_frequency', [
  'daily',
  'weekly',
  'monthly',
]);

export const materialCategory = pgEnum('material_category', [
  'sand_gravel',
  'limestone',
  'steel',
  'aluminum',
  'copper',
  'other',
]);
