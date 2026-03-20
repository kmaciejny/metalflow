import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface Counterparty {
  id: string;
  name: string;
  type: string;
  contactEmail: string | null;
  contactPhone: string | null;
  addressCity: string | null;
  addressState: string | null;
  notes: string | null;
  trustScore: string | null;
  totalReviews: number;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  counterpartyId: string;
  tradeId: string | null;
  rating: number;
  onTimeDelivery: boolean | null;
  qualityAccurate: boolean | null;
  communicationRating: number | null;
  notes: string | null;
  createdAt: string;
}

interface CounterpartyStore {
  counterparties: Counterparty[];
  loading: boolean;
  error: string | null;
  fetchCounterparties: () => Promise<void>;
}

export const useCounterpartyStore = create<CounterpartyStore>((set) => ({
  counterparties: [],
  loading: false,
  error: null,

  fetchCounterparties: async () => {
    set({ loading: true, error: null });
    try {
      const data = await apiFetch<Counterparty[]>('/counterparties');
      set({ counterparties: data, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to fetch counterparties',
        loading: false,
      });
    }
  },
}));
