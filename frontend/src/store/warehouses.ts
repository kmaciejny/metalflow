import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface Warehouse {
  id: string;
  name: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string;
  state: string;
  zip: string;
  lat: string | null;
  lng: string | null;
  capacityTons: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

interface WarehouseStore {
  warehouses: Warehouse[];
  loading: boolean;
  error: string | null;
  fetchWarehouses: () => Promise<void>;
}

export const useWarehouseStore = create<WarehouseStore>((set) => ({
  warehouses: [],
  loading: false,
  error: null,

  fetchWarehouses: async () => {
    set({ loading: true, error: null });
    try {
      const warehouses = await apiFetch<Warehouse[]>('/warehouses');
      set({ warehouses, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch', loading: false });
    }
  },
}));
