import { Hono } from 'hono';
import { eq, sql, count, desc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { inventoryItems, warehouses, shipments, trades, uploads, discrepancies, counterparties } from '../db/schema/index.js';

const dashboard = new Hono();

dashboard.get('/stats', async (c) => {
  // Run all queries in parallel
  const [inventoryStats, warehouseCount, shipmentStats, uploadStats, discrepancyStats, topCounterparties, materialBreakdown] = await Promise.all([
    // Total inventory tonnage and item count
    db
      .select({
        totalItems: count(),
        totalQuantity: sql<string>`COALESCE(SUM(CAST(${inventoryItems.quantity} AS NUMERIC)), 0)`,
      })
      .from(inventoryItems),

    // Warehouse count
    db.select({ count: count() }).from(warehouses),

    // Pending shipments
    db
      .select({
        pending: count(),
      })
      .from(shipments)
      .where(eq(shipments.status, 'pending')),

    // Recent uploads
    db
      .select({ count: count() })
      .from(uploads),

    // Open discrepancies
    db
      .select({ count: count() })
      .from(discrepancies)
      .where(eq(discrepancies.status, 'open')),

    // Top counterparties by trust score
    db
      .select({
        id: counterparties.id,
        name: counterparties.name,
        trustScore: counterparties.trustScore,
        totalReviews: counterparties.totalReviews,
        type: counterparties.type,
      })
      .from(counterparties)
      .where(sql`${counterparties.trustScore} IS NOT NULL`)
      .orderBy(desc(counterparties.trustScore))
      .limit(5),

    // Material category breakdown
    db
      .select({
        category: inventoryItems.materialCategory,
        itemCount: count(),
        totalQuantity: sql<string>`COALESCE(SUM(CAST(${inventoryItems.quantity} AS NUMERIC)), 0)`,
      })
      .from(inventoryItems)
      .groupBy(inventoryItems.materialCategory),
  ]);

  return c.json({
    inventory: {
      totalItems: inventoryStats[0].totalItems,
      totalQuantity: Number(inventoryStats[0].totalQuantity).toFixed(0),
    },
    warehouses: warehouseCount[0].count,
    pendingShipments: shipmentStats[0].pending,
    totalUploads: uploadStats[0].count,
    openDiscrepancies: discrepancyStats[0].count,
    topCounterparties: topCounterparties.map((cp) => ({
      id: cp.id,
      name: cp.name,
      trustScore: cp.trustScore,
      totalReviews: cp.totalReviews,
      type: cp.type,
    })),
    materialBreakdown: materialBreakdown.map((mb) => ({
      category: mb.category,
      itemCount: mb.itemCount,
      totalQuantity: Number(mb.totalQuantity).toFixed(0),
    })),
  });
});

export { dashboard };
