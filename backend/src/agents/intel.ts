import { eq, sql, desc } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { inventoryItems, trades, warehouses, counterparties, marketReports } from '../db/schema/index.js';

export class IntelAgent extends BaseAgent {
  name = 'intel' as const;
  description = 'Aggregates anonymized data and generates market intelligence reports';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'generate-report':
        return this.generateMarketReport(task);
      case 'price-analysis':
        return this.priceAnalysis(task);
      case 'supply-demand-summary':
        return this.supplyDemandSummary(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  private async generateMarketReport(task: AgentTask): Promise<AgentResult> {
    const { frequency, region } = task.payload as {
      frequency: 'daily' | 'weekly' | 'monthly';
      region?: string;
    };

    const now = new Date();
    const periodDays = frequency === 'daily' ? 1 : frequency === 'weekly' ? 7 : 30;
    const periodStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

    // Aggregate inventory data (anonymized — no warehouse names or IDs)
    const inventoryAgg = await db
      .select({
        materialName: inventoryItems.materialName,
        totalQuantity: sql<string>`SUM(CAST(${inventoryItems.quantity} AS NUMERIC))`,
        avgPrice: sql<string>`AVG(CAST(${inventoryItems.pricePerUnit} AS NUMERIC))`,
        itemCount: sql<number>`COUNT(*)`,
      })
      .from(inventoryItems)
      .groupBy(inventoryItems.materialName);

    // Aggregate trade data
    const tradeAgg = await db
      .select({
        totalTrades: sql<number>`COUNT(*)`,
        totalVolume: sql<string>`COALESCE(SUM(CAST(${trades.quantity} AS NUMERIC)), 0)`,
        totalValue: sql<string>`COALESCE(SUM(CAST(${trades.totalPrice} AS NUMERIC)), 0)`,
        avgPricePerUnit: sql<string>`COALESCE(AVG(CAST(${trades.pricePerUnit} AS NUMERIC)), 0)`,
      })
      .from(trades);

    // Build supply by material
    const supplyByMaterial: Record<string, number> = {};
    const topMaterials: Array<{ name: string; quantity: number; avgPrice: number }> = [];

    for (const row of inventoryAgg) {
      supplyByMaterial[row.materialName] = Number(row.totalQuantity);
      topMaterials.push({
        name: row.materialName,
        quantity: Number(row.totalQuantity),
        avgPrice: Number(row.avgPrice ?? 0),
      });
    }

    topMaterials.sort((a, b) => b.quantity - a.quantity);

    // Aggregate demand by region (from counterparties + trades)
    const demandByRegion: Record<string, number> = {};
    const buyerDemand = await db
      .select({
        state: counterparties.addressState,
        totalDemand: sql<string>`COALESCE(SUM(CAST(${trades.quantity} AS NUMERIC)), 0)`,
      })
      .from(trades)
      .innerJoin(counterparties, eq(trades.counterpartyId, counterparties.id))
      .groupBy(counterparties.addressState);

    for (const row of buyerDemand) {
      if (row.state) {
        demandByRegion[row.state] = Number(row.totalDemand);
      }
    }

    const totalSupply = topMaterials.reduce((sum, m) => sum + m.quantity, 0);
    const totalDemand = Number(tradeAgg[0]?.totalVolume ?? 0);
    const avgPricePerTon = Number(tradeAgg[0]?.avgPricePerUnit ?? 0);

    const reportData = {
      avgPricePerTon,
      priceChange: 0, // Would compare to previous period in production
      totalSupply,
      totalDemand,
      supplyByMaterial,
      demandByRegion,
      topMaterials: topMaterials.slice(0, 10),
      priceHistory: [], // Would aggregate historical data in production
    };

    const summary = [
      `Market Report (${frequency}) — ${region ?? 'All Regions'}`,
      `Total supply: ${totalSupply.toLocaleString()} tons across ${topMaterials.length} materials.`,
      `Total demand: ${totalDemand.toLocaleString()} tons from ${Object.keys(demandByRegion).length} regions.`,
      `Average price: $${avgPricePerTon.toFixed(2)}/ton.`,
      topMaterials[0]
        ? `Top material: ${topMaterials[0].name} (${topMaterials[0].quantity.toLocaleString()} tons at $${topMaterials[0].avgPrice.toFixed(2)}/ton).`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    // Persist report
    const [report] = await db
      .insert(marketReports)
      .values({
        title: `${frequency.charAt(0).toUpperCase() + frequency.slice(1)} Market Report — ${region ?? 'All Regions'}`,
        frequency,
        materialCategory: null,
        region: region ?? null,
        summary,
        data: reportData,
        periodStart,
        periodEnd: now,
      })
      .returning();

    return {
      success: true,
      data: {
        reportId: report.id,
        summary,
        ...reportData,
      },
    };
  }

  private async priceAnalysis(task: AgentTask): Promise<AgentResult> {
    const { materialName } = task.payload as { materialName?: string };

    const items = materialName
      ? await db
          .select()
          .from(inventoryItems)
          .where(sql`LOWER(${inventoryItems.materialName}) LIKE ${`%${materialName.toLowerCase()}%`}`)
      : await db.select().from(inventoryItems);

    const priceData = items
      .filter((i) => i.pricePerUnit)
      .map((i) => ({
        material: i.materialName,
        price: Number(i.pricePerUnit),
        quantity: Number(i.quantity),
      }));

    if (priceData.length === 0) {
      return {
        success: true,
        data: { message: 'No price data available', materials: [] },
      };
    }

    const prices = priceData.map((p) => p.price);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    return {
      success: true,
      data: {
        materialFilter: materialName ?? 'all',
        sampleSize: priceData.length,
        avgPrice: Number(avgPrice.toFixed(2)),
        minPrice,
        maxPrice,
        spread: Number((maxPrice - minPrice).toFixed(2)),
        materials: priceData,
      },
    };
  }

  private async supplyDemandSummary(_task: AgentTask): Promise<AgentResult> {
    // Supply: total available inventory
    const [supplyRow] = await db
      .select({
        totalTons: sql<string>`COALESCE(SUM(CAST(${inventoryItems.quantity} AS NUMERIC)), 0)`,
        materialCount: sql<number>`COUNT(DISTINCT ${inventoryItems.materialName})`,
        warehouseCount: sql<number>`COUNT(DISTINCT ${inventoryItems.warehouseId})`,
      })
      .from(inventoryItems)
      .where(eq(inventoryItems.status, 'available'));

    // Demand: confirmed + pending trades
    const [demandRow] = await db
      .select({
        totalTons: sql<string>`COALESCE(SUM(CAST(${trades.quantity} AS NUMERIC)), 0)`,
        tradeCount: sql<number>`COUNT(*)`,
        totalValue: sql<string>`COALESCE(SUM(CAST(${trades.totalPrice} AS NUMERIC)), 0)`,
      })
      .from(trades)
      .where(sql`${trades.status} IN ('pending', 'confirmed')`);

    const supply = Number(supplyRow.totalTons);
    const demand = Number(demandRow.totalTons);
    const ratio = demand > 0 ? Number((supply / demand).toFixed(2)) : 0;

    return {
      success: true,
      data: {
        supply: {
          totalTons: supply,
          materials: supplyRow.materialCount,
          warehouses: supplyRow.warehouseCount,
        },
        demand: {
          totalTons: demand,
          trades: demandRow.tradeCount,
          totalValue: Number(demandRow.totalValue),
        },
        supplyDemandRatio: ratio,
        marketCondition: ratio > 2 ? 'oversupply' : ratio > 1 ? 'balanced' : ratio > 0 ? 'undersupply' : 'no_demand',
      },
    };
  }
}
