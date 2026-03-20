import { pgTable, uuid, varchar, jsonb, text, timestamp } from 'drizzle-orm/pg-core';
import { agentTaskStatus } from './enums.js';

export const agentTasks = pgTable('agent_tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  agentName: varchar('agent_name', { length: 50 }).notNull(),
  taskType: varchar('task_type', { length: 100 }).notNull(),
  payload: jsonb('payload').default({}).notNull(),
  result: jsonb('result'),
  status: agentTaskStatus('status').default('queued').notNull(),
  error: text('error'),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
