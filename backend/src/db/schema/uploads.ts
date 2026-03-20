import { pgTable, uuid, varchar, integer, text, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { uploadStatus } from './enums.js';
import { warehouses } from './warehouses.js';
import { users } from './users.js';

export const uploads = pgTable('uploads', {
  id: uuid('id').primaryKey().defaultRandom(),
  warehouseId: uuid('warehouse_id').references(() => warehouses.id).notNull(),
  uploadedBy: uuid('uploaded_by').references(() => users.id),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  fileType: varchar('file_type', { length: 50 }).notNull(), // csv, email
  status: uploadStatus('status').default('pending').notNull(),
  totalRows: integer('total_rows'),
  processedRows: integer('processed_rows').default(0),
  errorRows: integer('error_rows').default(0),
  errors: jsonb('errors').$type<Array<{ row: number; field: string; message: string }>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});
