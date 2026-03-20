import { eq, and, sql } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { inventoryItems, discrepancies, uploads } from '../db/schema/index.js';

interface DiscrepancyRecord {
  warehouseId: string;
  inventoryItemId?: string;
  type: 'quantity_mismatch' | 'missing_item' | 'extra_item' | 'price_mismatch';
  materialName: string;
  expectedQuantity?: string;
  actualQuantity?: string;
  difference?: string;
  unit?: string;
  description: string;
}

export class ReconAgent extends BaseAgent {
  name = 'recon' as const;
  description = 'Cross-references inventory data between counterparties, flags mismatches';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'reconcile-upload':
        return this.reconcileUpload(task);
      case 'full-reconciliation':
        return this.fullReconciliation(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  /**
   * Compare newly uploaded data against existing inventory.
   * After a CSV upload, check for quantity/price mismatches on matching materials.
   */
  private async reconcileUpload(task: AgentTask): Promise<AgentResult> {
    const { warehouseId, uploadId } = task.payload as {
      warehouseId: string;
      uploadId: string;
    };

    // Get existing inventory for this warehouse (pre-upload)
    const existingItems = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.warehouseId, warehouseId));

    // Group by materialName + materialCode for comparison
    const existingMap = new Map<string, typeof existingItems[number]>();
    for (const item of existingItems) {
      const key = `${item.materialName.toLowerCase()}|${(item.materialCode ?? '').toLowerCase()}`;
      // Keep the oldest item as "expected" (the one that was there before upload)
      if (!existingMap.has(key)) {
        existingMap.set(key, item);
      }
    }

    // Find duplicates — items with same material that appeared after upload
    const duplicateGroups = new Map<string, typeof existingItems>();
    for (const item of existingItems) {
      const key = `${item.materialName.toLowerCase()}|${(item.materialCode ?? '').toLowerCase()}`;
      if (!duplicateGroups.has(key)) {
        duplicateGroups.set(key, []);
      }
      duplicateGroups.get(key)!.push(item);
    }

    const newDiscrepancies: DiscrepancyRecord[] = [];

    for (const [key, items] of duplicateGroups) {
      if (items.length < 2) continue;

      // Sort by createdAt ascending - first is "expected", latest is "actual" from upload
      items.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      const expected = items[0];
      const actual = items[items.length - 1];

      const expectedQty = Number(expected.quantity);
      const actualQty = Number(actual.quantity);

      if (expectedQty !== actualQty) {
        newDiscrepancies.push({
          warehouseId,
          inventoryItemId: expected.id,
          type: 'quantity_mismatch',
          materialName: expected.materialName,
          expectedQuantity: expected.quantity,
          actualQuantity: actual.quantity,
          difference: (actualQty - expectedQty).toString(),
          unit: expected.unit,
          description: `Quantity mismatch for ${expected.materialName}: expected ${expectedQty} ${expected.unit}, uploaded ${actualQty} ${actual.unit}`,
        });
      }

      const expectedPrice = Number(expected.pricePerUnit ?? 0);
      const actualPrice = Number(actual.pricePerUnit ?? 0);

      if (expected.pricePerUnit && actual.pricePerUnit && expectedPrice !== actualPrice) {
        newDiscrepancies.push({
          warehouseId,
          inventoryItemId: expected.id,
          type: 'price_mismatch',
          materialName: expected.materialName,
          expectedQuantity: expected.pricePerUnit,
          actualQuantity: actual.pricePerUnit,
          difference: (actualPrice - expectedPrice).toString(),
          unit: 'USD',
          description: `Price mismatch for ${expected.materialName}: expected $${expectedPrice}/unit, uploaded $${actualPrice}/unit`,
        });
      }
    }

    // Insert discrepancies
    if (newDiscrepancies.length > 0) {
      await db.insert(discrepancies).values(newDiscrepancies);
    }

    return {
      success: true,
      data: {
        warehouseId,
        uploadId,
        discrepanciesFound: newDiscrepancies.length,
        discrepancies: newDiscrepancies.map((d) => ({
          type: d.type,
          material: d.materialName,
          description: d.description,
        })),
      },
    };
  }

  /**
   * Run a full reconciliation across a warehouse's inventory.
   * Checks for anomalies: negative quantities, stale data, missing prices, etc.
   */
  private async fullReconciliation(task: AgentTask): Promise<AgentResult> {
    const { warehouseId } = task.payload as { warehouseId: string };

    const items = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.warehouseId, warehouseId));

    const newDiscrepancies: DiscrepancyRecord[] = [];

    for (const item of items) {
      const qty = Number(item.quantity);

      // Flag zero or negative quantities
      if (qty <= 0) {
        newDiscrepancies.push({
          warehouseId,
          inventoryItemId: item.id,
          type: 'quantity_mismatch',
          materialName: item.materialName,
          expectedQuantity: '> 0',
          actualQuantity: item.quantity,
          difference: item.quantity,
          unit: item.unit,
          description: `${item.materialName} has ${qty <= 0 ? 'zero or negative' : 'zero'} quantity (${qty} ${item.unit})`,
        });
      }

      // Flag items missing price
      if (!item.pricePerUnit) {
        newDiscrepancies.push({
          warehouseId,
          inventoryItemId: item.id,
          type: 'missing_item',
          materialName: item.materialName,
          description: `${item.materialName} is missing price per unit — may affect trade valuations`,
        });
      }

      // Flag stale items (last counted > 30 days ago or never counted)
      if (item.lastCountedAt) {
        const daysSinceCount = (Date.now() - new Date(item.lastCountedAt).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceCount > 30) {
          newDiscrepancies.push({
            warehouseId,
            inventoryItemId: item.id,
            type: 'quantity_mismatch',
            materialName: item.materialName,
            description: `${item.materialName} has not been counted in ${Math.floor(daysSinceCount)} days — physical count recommended`,
          });
        }
      }
    }

    // Check for duplicate material entries
    const materialCounts = new Map<string, number>();
    for (const item of items) {
      const key = item.materialName.toLowerCase();
      materialCounts.set(key, (materialCounts.get(key) ?? 0) + 1);
    }
    for (const [material, count] of materialCounts) {
      if (count > 1) {
        newDiscrepancies.push({
          warehouseId,
          type: 'extra_item',
          materialName: material,
          description: `${material} appears ${count} times in inventory — possible duplicate entries`,
        });
      }
    }

    // Insert new discrepancies
    if (newDiscrepancies.length > 0) {
      await db.insert(discrepancies).values(newDiscrepancies);
    }

    return {
      success: true,
      data: {
        warehouseId,
        itemsChecked: items.length,
        discrepanciesFound: newDiscrepancies.length,
        summary: {
          quantityIssues: newDiscrepancies.filter((d) => d.type === 'quantity_mismatch').length,
          missingData: newDiscrepancies.filter((d) => d.type === 'missing_item').length,
          duplicates: newDiscrepancies.filter((d) => d.type === 'extra_item').length,
          priceIssues: newDiscrepancies.filter((d) => d.type === 'price_mismatch').length,
        },
      },
    };
  }
}
