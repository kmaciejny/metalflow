import { eq, sql } from 'drizzle-orm';
import { BaseAgent } from './base-agent.js';
import type { AgentTask, AgentResult } from './types.js';
import { db } from '../db/index.js';
import { shipments, warehouses, counterparties } from '../db/schema/index.js';

// Simulated carrier rates (in production, this would hit actual freight APIs)
const CARRIERS = [
  { name: 'Tennessee Freight Lines', ratePerTonMile: 0.12, maxTons: 25, reliability: 0.95 },
  { name: 'Delta Barge Services', ratePerTonMile: 0.06, maxTons: 1500, reliability: 0.88 },
  { name: 'Appalachian Haulers', ratePerTonMile: 0.14, maxTons: 22, reliability: 0.92 },
  { name: 'Southeastern Logistics', ratePerTonMile: 0.11, maxTons: 28, reliability: 0.97 },
  { name: 'River City Transport', ratePerTonMile: 0.13, maxTons: 24, reliability: 0.90 },
  { name: 'Gulf Coast Flatbed Express', ratePerTonMile: 0.10, maxTons: 30, reliability: 0.93 },
  { name: 'Steel Belt Haulers', ratePerTonMile: 0.09, maxTons: 40, reliability: 0.91 },
];

// Simple distance estimation (Haversine in miles between two lat/lng points)
function estimateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// City coordinates for route estimation
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  // Tennessee (original)
  'Nashville': { lat: 36.1627, lng: -86.7816 },
  'Memphis': { lat: 35.1495, lng: -90.0490 },
  'Chattanooga': { lat: 35.0456, lng: -85.3097 },
  'Knoxville': { lat: 35.9606, lng: -83.9207 },
  'New Johnsonville': { lat: 36.0212, lng: -87.9667 },
  'Camden': { lat: 36.0587, lng: -88.0978 },
  // Georgia
  'Atlanta': { lat: 33.7490, lng: -84.3880 },
  'Savannah': { lat: 32.0809, lng: -81.0912 },
  'Augusta': { lat: 33.4735, lng: -81.9748 },
  'Macon': { lat: 32.8407, lng: -83.6324 },
  // Alabama
  'Birmingham': { lat: 33.5207, lng: -86.8025 },
  'Huntsville': { lat: 34.7304, lng: -86.5861 },
  'Mobile': { lat: 30.6954, lng: -88.0399 },
  // Mississippi
  'Jackson': { lat: 32.2988, lng: -90.1848 },
  'Gulfport': { lat: 30.3674, lng: -89.0928 },
  // South Carolina
  'Charleston': { lat: 32.7765, lng: -79.9311 },
  'Columbia': { lat: 34.0007, lng: -81.0348 },
  // North Carolina
  'Charlotte': { lat: 35.2271, lng: -80.8431 },
  'Raleigh': { lat: 35.7796, lng: -78.6382 },
  // Kentucky
  'Louisville': { lat: 38.2527, lng: -85.7585 },
  'Lexington': { lat: 38.0406, lng: -84.5037 },
  // Major metal industry hubs
  'Houston': { lat: 29.7604, lng: -95.3698 },
  'Chicago': { lat: 41.8781, lng: -87.6298 },
  'Pittsburgh': { lat: 40.4406, lng: -79.9959 },
  'St. Louis': { lat: 38.6270, lng: -90.1994 },
};

export class LogisticsAgent extends BaseAgent {
  name = 'logistics' as const;
  description = 'Integrates with freight APIs, optimizes routes, schedules shipments';

  async execute(task: AgentTask): Promise<AgentResult> {
    switch (task.taskType) {
      case 'rate-shop':
        return this.rateShop(task);
      case 'schedule-shipment':
        return this.scheduleShipment(task);
      case 'optimize-route':
        return this.optimizeRoute(task);
      case 'track-shipment':
        return this.trackShipment(task);
      default:
        return { success: false, error: `Unknown task type: ${task.taskType}` };
    }
  }

  private async rateShop(task: AgentTask): Promise<AgentResult> {
    const { originCity, destinationCity, quantity, unit } = task.payload as {
      originCity: string;
      destinationCity: string;
      quantity: number;
      unit: string;
    };

    const origin = CITY_COORDS[originCity];
    const dest = CITY_COORDS[destinationCity];

    if (!origin || !dest) {
      return { success: false, error: `Unknown city: ${!origin ? originCity : destinationCity}` };
    }

    const distance = estimateDistance(origin.lat, origin.lng, dest.lat, dest.lng);
    const tonQuantity = unit === 'ton' ? quantity : quantity / 2000; // rough lb->ton

    const quotes = CARRIERS
      .filter((c) => c.maxTons >= tonQuantity || tonQuantity > 100) // Barge for large quantities
      .map((carrier) => {
        const truckLoads = Math.ceil(tonQuantity / carrier.maxTons);
        const totalCost = distance * tonQuantity * carrier.ratePerTonMile;

        return {
          carrier: carrier.name,
          distance: Math.round(distance),
          truckLoads,
          costPerTon: Number((totalCost / tonQuantity).toFixed(2)),
          totalCost: Number(totalCost.toFixed(2)),
          reliability: carrier.reliability,
          estimatedDays: Math.ceil(distance / 400) + (truckLoads > 1 ? truckLoads - 1 : 0),
        };
      })
      .sort((a, b) => a.totalCost - b.totalCost);

    return {
      success: true,
      data: {
        route: `${originCity} → ${destinationCity}`,
        distance: Math.round(distance),
        quantity: `${tonQuantity} tons`,
        quotes,
        recommended: quotes[0],
      },
    };
  }

  private async scheduleShipment(task: AgentTask): Promise<AgentResult> {
    const { shipmentId, carrierName, scheduledDate } = task.payload as {
      shipmentId: string;
      carrierName: string;
      scheduledDate: string;
    };

    const [shipment] = await db
      .update(shipments)
      .set({
        carrierName,
        scheduledAt: new Date(scheduledDate),
        status: 'pending',
        updatedAt: new Date(),
      })
      .where(eq(shipments.id, shipmentId))
      .returning();

    if (!shipment) {
      return { success: false, error: 'Shipment not found' };
    }

    return {
      success: true,
      data: {
        shipmentId: shipment.id,
        carrier: carrierName,
        scheduledAt: scheduledDate,
        status: shipment.status,
        message: `Shipment scheduled with ${carrierName} for ${new Date(scheduledDate).toLocaleDateString()}`,
      },
    };
  }

  private async optimizeRoute(task: AgentTask): Promise<AgentResult> {
    const { warehouseId } = task.payload as { warehouseId: string };

    // Get all pending shipments for this warehouse
    const pendingShipments = await db
      .select({
        shipment: shipments,
        counterparty: counterparties,
      })
      .from(shipments)
      .leftJoin(counterparties, eq(shipments.counterpartyId, counterparties.id))
      .where(eq(shipments.warehouseId, warehouseId));

    const [warehouse] = await db.select().from(warehouses).where(eq(warehouses.id, warehouseId));

    if (!warehouse) {
      return { success: false, error: 'Warehouse not found' };
    }

    // Group shipments by destination city for consolidation opportunities
    const byDestination = new Map<string, typeof pendingShipments>();
    for (const s of pendingShipments) {
      const city = s.counterparty?.addressCity ?? 'Unknown';
      if (!byDestination.has(city)) byDestination.set(city, []);
      byDestination.get(city)!.push(s);
    }

    const optimizations = [];
    for (const [city, cityShipments] of byDestination) {
      if (cityShipments.length > 1) {
        const totalTons = cityShipments.reduce((sum, s) => sum + Number(s.shipment.quantity), 0);
        optimizations.push({
          destination: city,
          shipmentsToConsolidate: cityShipments.length,
          totalTons,
          estimatedSavings: `$${(totalTons * 0.5).toFixed(0)}`, // rough estimate
          recommendation: `Consolidate ${cityShipments.length} shipments to ${city} (${totalTons} tons total) for better freight rates`,
        });
      }
    }

    return {
      success: true,
      data: {
        warehouse: warehouse.name,
        totalPendingShipments: pendingShipments.length,
        uniqueDestinations: byDestination.size,
        optimizations,
        message: optimizations.length > 0
          ? `Found ${optimizations.length} consolidation opportunities`
          : 'No consolidation opportunities — all shipments are to unique destinations',
      },
    };
  }

  private async trackShipment(task: AgentTask): Promise<AgentResult> {
    const { shipmentId } = task.payload as { shipmentId: string };

    const [shipment] = await db
      .select()
      .from(shipments)
      .where(eq(shipments.id, shipmentId));

    if (!shipment) {
      return { success: false, error: 'Shipment not found' };
    }

    // Simulated tracking (in production, this queries carrier API)
    const tracking = {
      shipmentId: shipment.id,
      carrier: shipment.carrierName,
      status: shipment.status,
      material: `${shipment.materialName} (${Number(shipment.quantity).toLocaleString()} ${shipment.unit})`,
      timeline: [
        { status: 'created', timestamp: shipment.createdAt, complete: true },
        { status: 'scheduled', timestamp: shipment.scheduledAt, complete: !!shipment.scheduledAt },
        { status: 'loading', timestamp: shipment.loadedAt, complete: !!shipment.loadedAt },
        { status: 'in_transit', timestamp: null, complete: shipment.status === 'in_transit' || shipment.status === 'delivered' },
        { status: 'delivered', timestamp: shipment.deliveredAt, complete: !!shipment.deliveredAt },
      ],
    };

    return { success: true, data: tracking };
  }
}
