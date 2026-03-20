import { eq, sql, and, ne } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { inventoryItems, counterparties, warehouses, trades, matchSuggestions } from '../db/schema/index.js';

interface MatchCandidate {
  sellerWarehouseId: string;
  sellerWarehouseName: string;
  buyerCounterpartyId: string;
  buyerName: string;
  materialName: string;
  materialCode: string | null;
  availableQuantity: number;
  suggestedQuantity: number;
  suggestedPrice: number;
  unit: string;
  score: number;
  reason: string;
}

export class MatchAgent extends BaseAgent {
  name = 'match' as const;
  description = 'Identifies optimal buyer-seller matches based on material, location, and price';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'scan-matches':
        return this.scanForMatches(task);
      case 'suggest-for-buyer':
        return this.suggestForBuyer(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  /**
   * Scan all available inventory and active buyers to generate match suggestions.
   */
  private async scanForMatches(_task: AgentTask): Promise<AgentResult> {
    // Get all available inventory with warehouse info
    const availableItems = await db
      .select({
        itemId: inventoryItems.id,
        warehouseId: inventoryItems.warehouseId,
        warehouseName: warehouses.name,
        warehouseState: warehouses.state,
        materialName: inventoryItems.materialName,
        materialCode: inventoryItems.materialCode,
        quantity: inventoryItems.quantity,
        unit: inventoryItems.unit,
        pricePerUnit: inventoryItems.pricePerUnit,
      })
      .from(inventoryItems)
      .innerJoin(warehouses, eq(inventoryItems.warehouseId, warehouses.id))
      .where(eq(inventoryItems.status, 'available'));

    // Get all buyers
    const buyers = await db
      .select()
      .from(counterparties)
      .where(sql`${counterparties.type} IN ('buyer', 'both')`);

    // Get existing active trades to understand demand patterns
    const recentTrades = await db
      .select({
        counterpartyId: trades.counterpartyId,
        materialName: inventoryItems.materialName,
        quantity: trades.quantity,
        pricePerUnit: trades.pricePerUnit,
      })
      .from(trades)
      .innerJoin(inventoryItems, eq(trades.inventoryItemId, inventoryItems.id))
      .where(sql`${trades.status} IN ('confirmed', 'fulfilled')`);

    // Build demand profile per buyer
    const buyerDemand = new Map<string, Map<string, { totalQty: number; avgPrice: number; count: number }>>();
    for (const trade of recentTrades) {
      if (!buyerDemand.has(trade.counterpartyId)) {
        buyerDemand.set(trade.counterpartyId, new Map());
      }
      const materialMap = buyerDemand.get(trade.counterpartyId)!;
      const existing = materialMap.get(trade.materialName) ?? { totalQty: 0, avgPrice: 0, count: 0 };
      existing.totalQty += Number(trade.quantity);
      existing.avgPrice = (existing.avgPrice * existing.count + Number(trade.pricePerUnit)) / (existing.count + 1);
      existing.count++;
      materialMap.set(trade.materialName, existing);
    }

    const candidates: MatchCandidate[] = [];

    for (const item of availableItems) {
      if (Number(item.quantity) <= 0 || !item.pricePerUnit) continue;

      for (const buyer of buyers) {
        let score = 50; // Base score
        let reasons: string[] = [];

        // Geographic proximity bonus (same state)
        if (buyer.addressState && item.warehouseState === buyer.addressState) {
          score += 20;
          reasons.push('same state — lower freight costs');
        }

        // Demand history bonus
        const demand = buyerDemand.get(buyer.id);
        if (demand) {
          const materialDemand = demand.get(item.materialName);
          if (materialDemand) {
            score += 25;
            reasons.push(`${buyer.name} has purchased this material ${materialDemand.count} time(s) before`);

            // Price match bonus
            const priceDiff = Math.abs(materialDemand.avgPrice - Number(item.pricePerUnit));
            if (priceDiff < 2) {
              score += 5;
              reasons.push('price aligns with historical purchases');
            }
          }
        }

        // Only suggest if score meets threshold
        if (score >= 60) {
          const availableQty = Number(item.quantity);
          const suggestedQty = Math.min(availableQty, Math.ceil(availableQty * 0.25)); // Suggest up to 25%

          candidates.push({
            sellerWarehouseId: item.warehouseId,
            sellerWarehouseName: item.warehouseName,
            buyerCounterpartyId: buyer.id,
            buyerName: buyer.name,
            materialName: item.materialName,
            materialCode: item.materialCode,
            availableQuantity: availableQty,
            suggestedQuantity: suggestedQty,
            suggestedPrice: Number(item.pricePerUnit),
            unit: item.unit,
            score: Math.min(score, 100),
            reason: reasons.join('; '),
          });
        }
      }
    }

    // Sort by score descending
    candidates.sort((a, b) => b.score - a.score);

    // Persist top suggestions
    const topCandidates = candidates.slice(0, 20);
    if (topCandidates.length > 0) {
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await db.insert(matchSuggestions).values(
        topCandidates.map((c) => ({
          sellerWarehouseId: c.sellerWarehouseId,
          buyerCounterpartyId: c.buyerCounterpartyId,
          materialName: c.materialName,
          materialCode: c.materialCode,
          availableQuantity: c.availableQuantity.toString(),
          suggestedQuantity: c.suggestedQuantity.toString(),
          suggestedPrice: c.suggestedPrice.toString(),
          unit: c.unit,
          score: c.score,
          reason: c.reason,
          status: 'pending',
          expiresAt,
        }))
      );
    }

    return {
      success: true,
      data: {
        scanned: {
          inventoryItems: availableItems.length,
          buyers: buyers.length,
        },
        matchesFound: candidates.length,
        topMatches: topCandidates.map((c) => ({
          buyer: c.buyerName,
          material: c.materialName,
          quantity: `${c.suggestedQuantity} ${c.unit}`,
          price: `$${c.suggestedPrice}/ton`,
          score: c.score,
          reason: c.reason,
        })),
      },
    };
  }

  /**
   * Find available materials that match a specific buyer's historical demand.
   */
  private async suggestForBuyer(task: AgentTask): Promise<AgentResult> {
    const { buyerId } = task.payload as { buyerId: string };

    const [buyer] = await db
      .select()
      .from(counterparties)
      .where(eq(counterparties.id, buyerId));

    if (!buyer) {
      return { success: false, error: 'Buyer not found' };
    }

    // Get buyer's trade history
    const history = await db
      .select({
        materialName: inventoryItems.materialName,
        quantity: trades.quantity,
        pricePerUnit: trades.pricePerUnit,
      })
      .from(trades)
      .innerJoin(inventoryItems, eq(trades.inventoryItemId, inventoryItems.id))
      .where(eq(trades.counterpartyId, buyerId));

    // Find matching available inventory
    const materials = [...new Set(history.map((h) => h.materialName))];

    if (materials.length === 0) {
      return {
        success: true,
        data: { buyer: buyer.name, suggestions: [], message: 'No trade history to base suggestions on' },
      };
    }

    const available = await db
      .select({
        materialName: inventoryItems.materialName,
        warehouseId: inventoryItems.warehouseId,
        warehouseName: warehouses.name,
        quantity: inventoryItems.quantity,
        pricePerUnit: inventoryItems.pricePerUnit,
        unit: inventoryItems.unit,
      })
      .from(inventoryItems)
      .innerJoin(warehouses, eq(inventoryItems.warehouseId, warehouses.id))
      .where(
        and(
          eq(inventoryItems.status, 'available'),
          sql`${inventoryItems.materialName} = ANY(${materials})`
        )
      );

    return {
      success: true,
      data: {
        buyer: buyer.name,
        basedOnTrades: history.length,
        suggestions: available.map((a) => ({
          material: a.materialName,
          warehouse: a.warehouseName,
          available: `${Number(a.quantity).toLocaleString()} ${a.unit}`,
          price: a.pricePerUnit ? `$${Number(a.pricePerUnit).toFixed(2)}/${a.unit}` : 'negotiable',
        })),
      },
    };
  }
}
