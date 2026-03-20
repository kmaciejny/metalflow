import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface Discrepancy {
  id: string;
  warehouseId: string;
  inventoryItemId: string | null;
  type: string;
  materialName: string;
  expectedQuantity: string | null;
  actualQuantity: string | null;
  difference: string | null;
  unit: string | null;
  description: string;
  status: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DiscrepancyStore {
  items: Discrepancy[];
  loading: boolean;
  error: string | null;
  fetchDiscrepancies: (warehouseId?: string) => Promise<void>;
  updateStatus: (id: string, status: 'acknowledged' | 'resolved' | 'dismissed') => Promise<void>;
}

export const useDiscrepancyStore = create<DiscrepancyStore>((set, get) => ({
  items: [],
  loading: false,
  error: null,

  fetchDiscrepancies: async (warehouseId?: string) => {
    set({ loading: true, error: null });
    try {
      const query = warehouseId ? `?warehouse_id=${warehouseId}` : '';
      const items = await apiFetch<Discrepancy[]>(`/discrepancies${query}`);
      set({ items, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to fetch discrepancies',
        loading: false,
      });
    }
  },

  updateStatus: async (id: string, status: 'acknowledged' | 'resolved' | 'dismissed') => {
    try {
      const updated = await apiFetch<Discrepancy>(`/discrepancies/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      set({
        items: get().items.map((item) => (item.id === id ? updated : item)),
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to update discrepancy',
      });
    }
  },
}));
