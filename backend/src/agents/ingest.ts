import { eq } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { inventoryItems, uploads } from '../db/schema/index.js';

interface CsvRow {
  materialName: string;
  materialCode?: string;
  description?: string;
  quantity: string;
  unit: string;
  pricePerUnit?: string;
  locationInYard?: string;
  status?: string;
  materialCategory?: string;
}

const VALID_CATEGORIES = ['sand_gravel', 'limestone', 'steel', 'aluminum', 'copper', 'other'] as const;

function detectMaterialCategory(name: string): (typeof VALID_CATEGORIES)[number] {
  const lower = name.toLowerCase();
  if (/steel|rebar|i-beam|hrc|crs|galvanized/.test(lower)) return 'steel';
  if (/aluminum|aluminium|billet/.test(lower)) return 'aluminum';
  if (/copper|cathode/.test(lower)) return 'copper';
  if (/limestone|crusher run|screenings/.test(lower)) return 'limestone';
  if (/sand|gravel|rip rap|river rock|pea gravel|fill|base gravel|washed/.test(lower)) return 'sand_gravel';
  return 'other';
}

const VALID_UNITS = ['ton', 'cubic_yard', 'pound', 'each'] as const;
const VALID_STATUSES = ['available', 'reserved', 'sold', 'in_transit'] as const;

function normalizeUnit(raw: string): (typeof VALID_UNITS)[number] | null {
  const lower = raw.trim().toLowerCase();
  const map: Record<string, (typeof VALID_UNITS)[number]> = {
    ton: 'ton',
    tons: 'ton',
    t: 'ton',
    cubic_yard: 'cubic_yard',
    'cubic yard': 'cubic_yard',
    'cubic yards': 'cubic_yard',
    cy: 'cubic_yard',
    pound: 'pound',
    pounds: 'pound',
    lb: 'pound',
    lbs: 'pound',
    each: 'each',
    ea: 'each',
    unit: 'each',
  };
  return map[lower] ?? null;
}

function normalizeStatus(raw: string | undefined): (typeof VALID_STATUSES)[number] {
  if (!raw) return 'available';
  const lower = raw.trim().toLowerCase().replace(/\s+/g, '_');
  if (VALID_STATUSES.includes(lower as (typeof VALID_STATUSES)[number])) {
    return lower as (typeof VALID_STATUSES)[number];
  }
  return 'available';
}

export function parseCsvContent(content: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = content.trim().split(/\r?\n/);
  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx]?.trim() ?? '';
    });
    rows.push(row);
  }

  return { headers, rows };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

// Map CSV column names to our schema fields
const COLUMN_MAP: Record<string, keyof CsvRow> = {
  material: 'materialName',
  material_name: 'materialName',
  'material name': 'materialName',
  materialname: 'materialName',
  name: 'materialName',
  product: 'materialName',
  code: 'materialCode',
  material_code: 'materialCode',
  'material code': 'materialCode',
  materialcode: 'materialCode',
  sku: 'materialCode',
  description: 'description',
  desc: 'description',
  quantity: 'quantity',
  qty: 'quantity',
  amount: 'quantity',
  tonnage: 'quantity',
  unit: 'unit',
  uom: 'unit',
  'unit of measure': 'unit',
  unit_of_measure: 'unit',
  price: 'pricePerUnit',
  price_per_unit: 'pricePerUnit',
  'price per unit': 'pricePerUnit',
  priceperunit: 'pricePerUnit',
  'unit price': 'pricePerUnit',
  unitprice: 'pricePerUnit',
  location: 'locationInYard',
  location_in_yard: 'locationInYard',
  'location in yard': 'locationInYard',
  locationinyard: 'locationInYard',
  yard: 'locationInYard',
  bay: 'locationInYard',
  status: 'status',
  category: 'materialCategory',
  material_category: 'materialCategory',
  'material category': 'materialCategory',
  materialcategory: 'materialCategory',
  type: 'materialCategory',
};

function mapRow(raw: Record<string, string>): Partial<CsvRow> {
  const mapped: Partial<CsvRow> = {};
  for (const [csvCol, value] of Object.entries(raw)) {
    const field = COLUMN_MAP[csvCol.toLowerCase()];
    if (field && value) {
      (mapped as Record<string, string>)[field] = value;
    }
  }
  return mapped;
}

export class IngestAgent extends BaseAgent {
  name = 'ingest' as const;
  description = 'Normalizes incoming data from CSV, email, ERP, and API sources';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'csv-upload':
        return this.processCsvUpload(task);
      case 'email-parse':
        return this.parseEmail(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  private async processCsvUpload(task: AgentTask): Promise<AgentResult> {
    const { uploadId, warehouseId, csvContent } = task.payload as {
      uploadId: string;
      warehouseId: string;
      csvContent: string;
    };

    const errors: Array<{ row: number; field: string; message: string }> = [];
    const validItems: Array<typeof inventoryItems.$inferInsert> = [];

    // Update upload status to processing
    await db.update(uploads).set({ status: 'processing' }).where(eq(uploads.id, uploadId));

    const { rows } = parseCsvContent(csvContent);
    const totalRows = rows.length;

    for (let i = 0; i < rows.length; i++) {
      const rowNum = i + 2; // 1-indexed + header row
      const mapped = mapRow(rows[i]);

      // Validate required fields
      if (!mapped.materialName) {
        errors.push({ row: rowNum, field: 'materialName', message: 'Material name is required' });
        continue;
      }
      if (!mapped.quantity) {
        errors.push({ row: rowNum, field: 'quantity', message: 'Quantity is required' });
        continue;
      }
      const qty = Number(mapped.quantity.replace(/,/g, ''));
      if (isNaN(qty) || qty < 0) {
        errors.push({ row: rowNum, field: 'quantity', message: `Invalid quantity: ${mapped.quantity}` });
        continue;
      }

      const unit = normalizeUnit(mapped.unit ?? 'ton');
      if (!unit) {
        errors.push({ row: rowNum, field: 'unit', message: `Unknown unit: ${mapped.unit}` });
        continue;
      }

      let pricePerUnit: string | undefined;
      if (mapped.pricePerUnit) {
        const price = Number(mapped.pricePerUnit.replace(/[$,]/g, ''));
        if (isNaN(price)) {
          errors.push({ row: rowNum, field: 'pricePerUnit', message: `Invalid price: ${mapped.pricePerUnit}` });
          continue;
        }
        pricePerUnit = price.toString();
      }

      // Determine material category from CSV column or auto-detect from name
      let category: (typeof VALID_CATEGORIES)[number] = 'sand_gravel';
      if (mapped.materialCategory && VALID_CATEGORIES.includes(mapped.materialCategory as (typeof VALID_CATEGORIES)[number])) {
        category = mapped.materialCategory as (typeof VALID_CATEGORIES)[number];
      } else {
        category = detectMaterialCategory(mapped.materialName);
      }

      validItems.push({
        warehouseId,
        materialName: mapped.materialName.trim(),
        materialCode: mapped.materialCode?.trim() || null,
        description: mapped.description?.trim() || null,
        quantity: qty.toString(),
        unit,
        pricePerUnit: pricePerUnit ?? null,
        status: normalizeStatus(mapped.status),
        locationInYard: mapped.locationInYard?.trim() || null,
        materialCategory: category,
      });
    }

    // Insert valid items
    if (validItems.length > 0) {
      await db.insert(inventoryItems).values(validItems);
    }

    // Update upload record
    await db
      .update(uploads)
      .set({
        status: errors.length > 0 && validItems.length === 0 ? 'failed' : 'completed',
        totalRows,
        processedRows: validItems.length,
        errorRows: errors.length,
        errors: errors.length > 0 ? errors : null,
        completedAt: new Date(),
      })
      .where(eq(uploads.id, uploadId));

    return {
      success: true,
      data: {
        totalRows,
        processedRows: validItems.length,
        errorRows: errors.length,
        errors,
      },
    };
  }

  private async parseEmail(task: AgentTask): Promise<AgentResult> {
    const { subject, body, from } = task.payload as {
      subject: string;
      body: string;
      from: string;
    };

    // Extract inventory-like data from email body using simple patterns
    const lines = body.split(/\r?\n/).filter((l) => l.trim());
    const extractedItems: Array<{ material: string; quantity: string; unit: string }> = [];

    // Pattern: look for lines with material names followed by numbers
    const materialPattern = /^(.+?)\s*[-:]\s*([\d,]+\.?\d*)\s*(tons?|lbs?|cubic\s*yards?|cy|each|ea)/i;

    for (const line of lines) {
      const match = line.match(materialPattern);
      if (match) {
        extractedItems.push({
          material: match[1].trim(),
          quantity: match[2].replace(/,/g, ''),
          unit: match[3],
        });
      }
    }

    return {
      success: true,
      data: {
        from,
        subject,
        extractedItems,
        requiresReview: true,
        message: extractedItems.length > 0
          ? `Extracted ${extractedItems.length} inventory items from email`
          : 'No inventory data found in email — requires manual review',
      },
    };
  }
}
