import { eq, sql, count, avg } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { users, warehouses, inventoryItems, trades, uploads, discrepancies, counterparties, counterpartyReviews } from '../db/schema/index.js';

export class SuccessAgent extends BaseAgent {
  name = 'success' as const;
  description = 'Manages customer onboarding, support, and relationship management';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'onboarding-status':
        return this.onboardingStatus(task);
      case 'health-score':
        return this.healthScore(task);
      case 'usage-summary':
        return this.usageSummary(task);
      case 'calculate-trust-score':
        return this.calculateTrustScore(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  /**
   * Check how far along a user is in their onboarding journey.
   */
  private async onboardingStatus(task: AgentTask): Promise<AgentResult> {
    const { userId } = task.payload as { userId: string };

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) return { success: false, error: 'User not found' };

    // Check onboarding milestones
    const [warehouseResult] = await db
      .select({ count: count() })
      .from(warehouses)
      .where(eq(warehouses.ownerId, userId));

    const hasWarehouse = warehouseResult.count > 0;

    let hasInventory = false;
    let hasUpload = false;
    if (hasWarehouse) {
      const userWarehouses = await db.select({ id: warehouses.id }).from(warehouses).where(eq(warehouses.ownerId, userId));
      const whIds = userWarehouses.map((w) => w.id);

      if (whIds.length > 0) {
        const [invResult] = await db
          .select({ count: count() })
          .from(inventoryItems)
          .where(sql`${inventoryItems.warehouseId} = ANY(${whIds})`);
        hasInventory = invResult.count > 0;

        const [uploadResult] = await db
          .select({ count: count() })
          .from(uploads)
          .where(sql`${uploads.warehouseId} = ANY(${whIds})`);
        hasUpload = uploadResult.count > 0;
      }
    }

    const steps = [
      { name: 'Account created', complete: true },
      { name: 'Warehouse added', complete: hasWarehouse },
      { name: 'First inventory uploaded', complete: hasUpload },
      { name: 'Inventory items added', complete: hasInventory },
    ];

    const completedSteps = steps.filter((s) => s.complete).length;
    const progress = Math.round((completedSteps / steps.length) * 100);

    return {
      success: true,
      data: {
        user: { name: user.name, email: user.email },
        steps,
        completedSteps,
        totalSteps: steps.length,
        progress,
        fullyOnboarded: progress === 100,
        nextStep: steps.find((s) => !s.complete)?.name ?? null,
      },
    };
  }

  /**
   * Calculate a health score for a user based on activity.
   */
  private async healthScore(task: AgentTask): Promise<AgentResult> {
    const { userId } = task.payload as { userId: string };

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) return { success: false, error: 'User not found' };

    const userWarehouses = await db
      .select({ id: warehouses.id })
      .from(warehouses)
      .where(eq(warehouses.ownerId, userId));

    const whIds = userWarehouses.map((w) => w.id);
    let score = 20; // Base score for having an account
    const factors: Array<{ factor: string; points: number; met: boolean }> = [];

    // Warehouse setup
    const hasWarehouse = whIds.length > 0;
    factors.push({ factor: 'Has warehouse', points: 15, met: hasWarehouse });
    if (hasWarehouse) score += 15;

    if (whIds.length > 0) {
      // Inventory activity
      const [invCount] = await db
        .select({ count: count() })
        .from(inventoryItems)
        .where(sql`${inventoryItems.warehouseId} = ANY(${whIds})`);
      const hasInventory = invCount.count > 0;
      factors.push({ factor: 'Has inventory items', points: 20, met: hasInventory });
      if (hasInventory) score += 20;

      // Upload activity
      const [uploadCount] = await db
        .select({ count: count() })
        .from(uploads)
        .where(sql`${uploads.warehouseId} = ANY(${whIds})`);
      const hasUploads = uploadCount.count > 0;
      factors.push({ factor: 'Has uploaded data', points: 15, met: hasUploads });
      if (hasUploads) score += 15;

      // Resolved discrepancies (shows engagement)
      const [resolvedCount] = await db
        .select({ count: count() })
        .from(discrepancies)
        .where(sql`${discrepancies.warehouseId} = ANY(${whIds}) AND ${discrepancies.status} = 'resolved'`);
      const hasResolvedDiscrepancies = resolvedCount.count > 0;
      factors.push({ factor: 'Resolves discrepancies', points: 15, met: hasResolvedDiscrepancies });
      if (hasResolvedDiscrepancies) score += 15;
    }

    // Multiple warehouses
    const multipleWh = whIds.length >= 2;
    factors.push({ factor: 'Multiple warehouses', points: 15, met: multipleWh });
    if (multipleWh) score += 15;

    const level =
      score >= 80 ? 'champion' :
      score >= 60 ? 'active' :
      score >= 40 ? 'engaged' :
      score >= 20 ? 'onboarding' : 'inactive';

    return {
      success: true,
      data: {
        user: { name: user.name, email: user.email },
        score: Math.min(score, 100),
        level,
        factors,
      },
    };
  }

  /**
   * Calculate and update trust score for a counterparty.
   */
  private async calculateTrustScore(task: AgentTask): Promise<AgentResult> {
    const { counterpartyId } = task.payload as { counterpartyId: string };

    const [cp] = await db.select().from(counterparties).where(eq(counterparties.id, counterpartyId));
    if (!cp) return { success: false, error: 'Counterparty not found' };

    const [stats] = await db
      .select({
        avgRating: avg(counterpartyReviews.rating),
        avgComm: avg(counterpartyReviews.communicationRating),
        reviewCount: count(),
      })
      .from(counterpartyReviews)
      .where(eq(counterpartyReviews.counterpartyId, counterpartyId));

    // Count on-time deliveries
    const [onTimeStats] = await db
      .select({
        onTimeCount: count(),
      })
      .from(counterpartyReviews)
      .where(sql`${counterpartyReviews.counterpartyId} = ${counterpartyId} AND ${counterpartyReviews.onTimeDelivery} = true`);

    const totalReviews = stats.reviewCount;
    if (totalReviews === 0) {
      await db
        .update(counterparties)
        .set({ trustScore: null, totalReviews: 0, updatedAt: new Date() })
        .where(eq(counterparties.id, counterpartyId));
      return { success: true, data: { trustScore: null, totalReviews: 0, message: 'No reviews yet' } };
    }

    const avgRating = Number(stats.avgRating ?? 0);
    const avgComm = Number(stats.avgComm ?? avgRating);
    const onTimeRate = totalReviews > 0 ? onTimeStats.onTimeCount / totalReviews : 0;

    // Weighted score: rating (50%) + on-time (25%) + communication (25%)
    const trustScore = (avgRating * 0.5) + (onTimeRate * 5 * 0.25) + (avgComm * 0.25);
    const clampedScore = Math.min(5, Math.max(0, trustScore));

    await db
      .update(counterparties)
      .set({
        trustScore: clampedScore.toFixed(2),
        totalReviews: totalReviews,
        updatedAt: new Date(),
      })
      .where(eq(counterparties.id, counterpartyId));

    return {
      success: true,
      data: {
        counterpartyId,
        trustScore: clampedScore.toFixed(2),
        totalReviews,
        breakdown: { avgRating, onTimeRate, avgComm },
      },
    };
  }

  /**
   * Generate a usage summary for a user.
   */
  private async usageSummary(_task: AgentTask): Promise<AgentResult> {
    // Platform-wide summary
    const [userCount] = await db.select({ count: count() }).from(users);
    const [warehouseCount] = await db.select({ count: count() }).from(warehouses);
    const [itemCount] = await db.select({ count: count() }).from(inventoryItems);
    const [tradeCount] = await db.select({ count: count() }).from(trades);
    const [uploadCount] = await db.select({ count: count() }).from(uploads);

    return {
      success: true,
      data: {
        platform: {
          users: userCount.count,
          warehouses: warehouseCount.count,
          inventoryItems: itemCount.count,
          trades: tradeCount.count,
          uploads: uploadCount.count,
        },
      },
    };
  }
}
