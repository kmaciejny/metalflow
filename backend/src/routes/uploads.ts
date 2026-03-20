import { Hono } from 'hono';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { uploads, inventoryItems } from '../db/schema/index.js';
import { parseCsvContent } from '../agents/ingest.js';
import { agentRegistry } from '../agents/index.js';
import type { AgentTask } from '../agents/types.js';

const uploadRoutes = new Hono();

// List all uploads
uploadRoutes.get('/', async (c) => {
  const warehouseId = c.req.query('warehouse_id');

  const results = warehouseId
    ? await db.select().from(uploads).where(eq(uploads.warehouseId, warehouseId)).orderBy(desc(uploads.createdAt))
    : await db.select().from(uploads).orderBy(desc(uploads.createdAt));

  return c.json(results);
});

// Get single upload
uploadRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const [upload] = await db.select().from(uploads).where(eq(uploads.id, id));
  if (!upload) {
    return c.json({ error: 'Upload not found' }, 404);
  }
  return c.json(upload);
});

// Upload CSV
const uploadSchema = z.object({
  warehouseId: z.string().uuid(),
  fileName: z.string().min(1),
  csvContent: z.string().min(1),
});

uploadRoutes.post('/csv', async (c) => {
  const body = await c.req.json();
  const parsed = uploadSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { warehouseId, fileName, csvContent } = parsed.data;

  // Validate CSV has content
  const { rows } = parseCsvContent(csvContent);
  if (rows.length === 0) {
    return c.json({ error: 'CSV file is empty or has no data rows' }, 400);
  }

  // Create upload record
  const [upload] = await db
    .insert(uploads)
    .values({
      warehouseId,
      fileName,
      fileType: 'csv',
      status: 'pending',
      totalRows: rows.length,
    })
    .returning();

  // Process synchronously (in Phase 2, this moves to BullMQ queue)
  const ingestAgent = agentRegistry.ingest;
  const task: AgentTask = {
    id: upload.id,
    agentName: 'ingest',
    taskType: 'csv-upload',
    payload: { uploadId: upload.id, warehouseId, csvContent },
  };

  const result = await ingestAgent.handle(task);

  // Run reconciliation after upload
  const reconAgent = agentRegistry.recon;
  const reconTask: AgentTask = {
    id: crypto.randomUUID(),
    agentName: 'recon',
    taskType: 'reconcile-upload',
    payload: { warehouseId, uploadId: upload.id },
  };
  const reconResult = await reconAgent.handle(reconTask);

  // Fetch updated upload record
  const [updatedUpload] = await db.select().from(uploads).where(eq(uploads.id, upload.id));

  return c.json({
    upload: updatedUpload,
    ingestion: result.data,
    reconciliation: reconResult.data,
  }, 201);
});

export { uploadRoutes };
