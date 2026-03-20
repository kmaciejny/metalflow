import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface Shipment {
  id: string;
  tradeId: string | null;
  warehouseId: string;
  counterpartyId: string | null;
  materialName: string;
  quantity: string;
  unit: string;
  status: string;
  carrierName: string | null;
  truckId: string | null;
  scheduledAt: string | null;
  loadedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ShipmentWithRelations {
  shipment: Shipment;
  warehouse: { id: string; name: string; city: string; state: string } | null;
  counterparty: { id: string; name: string; addressCity: string | null; addressState: string | null } | null;
}

interface RateQuote {
  carrier: string;
  distance: number;
  truckLoads: number;
  costPerTon: number;
  totalCost: number;
  reliability: number;
  estimatedDays: number;
}

interface RateShopResult {
  route: string;
  distance: number;
  quantity: string;
  quotes: RateQuote[];
  recommended: RateQuote;
}

interface ShipmentStore {
  shipments: ShipmentWithRelations[];
  rateShopResult: RateShopResult | null;
  loading: boolean;
  error: string | null;
  fetchShipments: (warehouseId?: string) => Promise<void>;
  updateStatus: (id: string, status: string) => Promise<void>;
  rateShop: (originCity: string, destinationCity: string, quantity: number, unit: string) => Promise<void>;
}

export const useShipmentStore = create<ShipmentStore>((set, get) => ({
  shipments: [],
  rateShopResult: null,
  loading: false,
  error: null,

  fetchShipments: async (warehouseId?: string) => {
    set({ loading: true, error: null });
    try {
      const query = warehouseId ? `?warehouse_id=${warehouseId}` : '';
      const shipments = await apiFetch<ShipmentWithRelations[]>(`/shipments${query}`);
      set({ shipments, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch', loading: false });
    }
  },

  updateStatus: async (id: string, status: string) => {
    try {
      await apiFetch(`/shipments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      // Refresh
      const shipments = await apiFetch<ShipmentWithRelations[]>('/shipments');
      set({ shipments });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Update failed' });
    }
  },

  rateShop: async (originCity: string, destinationCity: string, quantity: number, unit: string) => {
    set({ loading: true, error: null, rateShopResult: null });
    try {
      const result = await apiFetch<RateShopResult>('/shipments/rate-shop', {
        method: 'POST',
        body: JSON.stringify({ originCity, destinationCity, quantity, unit }),
      });
      set({ rateShopResult: result, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Rate shop failed', loading: false });
    }
  },
}));
