import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { api } from './routes/index.js';
import { errorHandler } from './middleware/error-handler.js';
import { initAgentQueue } from './agents/queue.js';
import { env } from './lib/env.js';

const app = new Hono();

// Middleware
app.use('*', logger());
app.use('*', cors({ origin: env.FRONTEND_URL }));
app.onError(errorHandler);

// Mount API routes
app.route('/api', api);

// Root redirect
app.get('/', (c) => c.json({ name: 'MetalFlow API', version: '0.1.0' }));

// Initialize agent queue
try {
  initAgentQueue(env.REDIS_URL);
} catch (err) {
  console.warn('[WARN] Failed to initialize agent queue (Redis may not be running):', err);
}

// Start server
serve({
  fetch: app.fetch,
  port: env.PORT,
}, (info) => {
  console.log(`MetalFlow API running on http://localhost:${info.port}`);
});
