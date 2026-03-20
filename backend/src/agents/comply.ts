import { eq, desc, sql } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { auditLog, trades, shipments, inventoryItems } from '../db/schema/index.js';

export class ComplyAgent extends BaseAgent {
  name = 'comply' as const;
  description = 'Monitors transactions for regulatory compliance, maintains audit trail';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'audit-trade':
        return this.auditTrade(task);
      case 'audit-shipment':
        return this.auditShipment(task);
      case 'compliance-check':
        return this.complianceCheck(task);
      case 'get-audit-trail':
        return this.getAuditTrail(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  private async auditTrade(task: AgentTask): Promise<AgentResult> {
    const { tradeId, action, userId, changes } = task.payload as {
      tradeId: string;
      action: string;
      userId?: string;
      changes?: Record<string, { from: unknown; to: unknown }>;
    };

    const [entry] = await db
      .insert(auditLog)
      .values({
        entityType: 'trade',
        entityId: tradeId,
        action,
        userId: userId ?? null,
        agentName: 'comply',
        changes: changes ?? null,
        metadata: { source: 'comply_agent', timestamp: new Date().toISOString() },
      })
      .returning();

    return {
      success: true,
      data: {
        auditId: entry.id,
        message: `Trade ${tradeId} — ${action} recorded in audit trail`,
      },
    };
  }

  private async auditShipment(task: AgentTask): Promise<AgentResult> {
    const { shipmentId, action, userId, changes } = task.payload as {
      shipmentId: string;
      action: string;
      userId?: string;
      changes?: Record<string, { from: unknown; to: unknown }>;
    };

    const [entry] = await db
      .insert(auditLog)
      .values({
        entityType: 'shipment',
        entityId: shipmentId,
        action,
        userId: userId ?? null,
        agentName: 'comply',
        changes: changes ?? null,
        metadata: { source: 'comply_agent', timestamp: new Date().toISOString() },
      })
      .returning();

    return {
      success: true,
      data: {
        auditId: entry.id,
        message: `Shipment ${shipmentId} — ${action} recorded in audit trail`,
      },
    };
  }

  private async complianceCheck(_task: AgentTask): Promise<AgentResult> {
    const issues: Array<{ severity: 'warning' | 'critical'; entity: string; description: string }> = [];

    // Check 1: Trades with missing counterparty info
    const tradesMissingInfo = await db
      .select({ id: trades.id, status: trades.status })
      .from(trades)
      .where(sql`${trades.status} IN ('confirmed', 'pending') AND ${trades.counterpartyId} IS NULL`);

    for (const trade of tradesMissingInfo) {
      issues.push({
        severity: 'critical',
        entity: `Trade ${trade.id}`,
        description: 'Confirmed/pending trade missing counterparty — cannot verify buyer identity',
      });
    }

    // Check 2: Shipments in transit without carrier info
    const shipmentsNoCarrier = await db
      .select({ id: shipments.id })
      .from(shipments)
      .where(sql`${shipments.status} = 'in_transit' AND ${shipments.carrierName} IS NULL`);

    for (const s of shipmentsNoCarrier) {
      issues.push({
        severity: 'critical',
        entity: `Shipment ${s.id}`,
        description: 'In-transit shipment has no carrier assigned — logistics traceability gap',
      });
    }

    // Check 3: Large trades (>$50k) without audit trail
    const largeTrades = await db
      .select({ id: trades.id, totalPrice: trades.totalPrice })
      .from(trades)
      .where(sql`CAST(${trades.totalPrice} AS NUMERIC) > 50000`);

    for (const trade of largeTrades) {
      const [auditEntry] = await db
        .select({ id: auditLog.id })
        .from(auditLog)
        .where(sql`${auditLog.entityType} = 'trade' AND ${auditLog.entityId} = ${trade.id}`);

      if (!auditEntry) {
        issues.push({
          severity: 'warning',
          entity: `Trade ${trade.id}`,
          description: `High-value trade ($${Number(trade.totalPrice).toLocaleString()}) has no audit trail entries`,
        });
      }
    }

    // Check 4: Inventory items with negative or zero quantity still marked available
    const badInventory = await db
      .select({ id: inventoryItems.id, materialName: inventoryItems.materialName, quantity: inventoryItems.quantity })
      .from(inventoryItems)
      .where(sql`CAST(${inventoryItems.quantity} AS NUMERIC) <= 0 AND ${inventoryItems.status} = 'available'`);

    for (const item of badInventory) {
      issues.push({
        severity: 'warning',
        entity: `Inventory ${item.materialName}`,
        description: `Marked as available but has ${item.quantity} quantity — status should be updated`,
      });
    }

    const critical = issues.filter((i) => i.severity === 'critical').length;
    const warnings = issues.filter((i) => i.severity === 'warning').length;

    return {
      success: true,
      data: {
        totalIssues: issues.length,
        critical,
        warnings,
        compliant: issues.length === 0,
        issues,
        message: issues.length === 0
          ? 'All compliance checks passed'
          : `Found ${critical} critical and ${warnings} warning issues`,
      },
    };
  }

  private async getAuditTrail(task: AgentTask): Promise<AgentResult> {
    const { entityType, entityId } = task.payload as {
      entityType?: string;
      entityId?: string;
    };

    let query = db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).$dynamic();

    if (entityType && entityId) {
      query = query.where(
        sql`${auditLog.entityType} = ${entityType} AND ${auditLog.entityId} = ${entityId}`
      );
    } else if (entityType) {
      query = query.where(eq(auditLog.entityType, entityType));
    }

    const entries = await query;

    return {
      success: true,
      data: {
        entries: entries.map((e) => ({
          id: e.id,
          entityType: e.entityType,
          entityId: e.entityId,
          action: e.action,
          agentName: e.agentName,
          changes: e.changes,
          timestamp: e.createdAt,
        })),
        total: entries.length,
      },
    };
  }
}
