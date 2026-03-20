import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface InventoryItem {
  id: string;
  warehouseId: string;
  materialName: string;
  materialCode: string | null;
  description: string | null;
  quantity: string;
  unit: string;
  pricePerUnit: string | null;
  status: string;
  materialCategory: string;
  locationInYard: string | null;
  lastCountedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface InventoryStore {
  items: InventoryItem[];
  loading: boolean;
  error: string | null;
  fetchItems: (warehouseId?: string) => Promise<void>;
}

export const useInventoryStore = create<InventoryStore>((set) => ({
  items: [],
  loading: false,
  error: null,
  fetchItems: async (warehouseId?: string) => {
    set({ loading: true, error: null });
    try {
      const query = warehouseId ? `?warehouse_id=${warehouseId}` : '';
      const items = await apiFetch<InventoryItem[]>(`/inventory${query}`);
      set({ items, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to fetch inventory',
        loading: false,
      });
    }
  },
}));
