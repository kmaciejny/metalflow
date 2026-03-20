import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface MatchSuggestion {
  id: string;
  sellerWarehouseId: string;
  buyerCounterpartyId: string;
  materialName: string;
  materialCode: string | null;
  availableQuantity: string;
  suggestedQuantity: string;
  suggestedPrice: string;
  unit: string;
  score: number;
  reason: string;
  status: string;
  expiresAt: string | null;
  createdAt: string;
}

interface ScanResult {
  scanned: { inventoryItems: number; buyers: number };
  matchesFound: number;
  topMatches: Array<{
    buyer: string;
    material: string;
    quantity: string;
    price: string;
    score: number;
    reason: string;
  }>;
}

interface MatchStore {
  suggestions: MatchSuggestion[];
  lastScan: ScanResult | null;
  loading: boolean;
  scanning: boolean;
  error: string | null;
  fetchSuggestions: (status?: string) => Promise<void>;
  runScan: () => Promise<void>;
  updateStatus: (id: string, status: 'accepted' | 'rejected') => Promise<void>;
}

export const useMatchStore = create<MatchStore>((set, get) => ({
  suggestions: [],
  lastScan: null,
  loading: false,
  scanning: false,
  error: null,

  fetchSuggestions: async (status?: string) => {
    set({ loading: true, error: null });
    try {
      const query = status ? `?status=${status}` : '';
      const suggestions = await apiFetch<MatchSuggestion[]>(`/matches${query}`);
      set({ suggestions, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch', loading: false });
    }
  },

  runScan: async () => {
    set({ scanning: true, error: null });
    try {
      const result = await apiFetch<ScanResult>('/matches/scan', { method: 'POST' });
      set({ lastScan: result, scanning: false });
      // Refresh suggestions
      const suggestions = await apiFetch<MatchSuggestion[]>('/matches');
      set({ suggestions });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Scan failed', scanning: false });
    }
  },

  updateStatus: async (id: string, status: 'accepted' | 'rejected') => {
    try {
      const updated = await apiFetch<MatchSuggestion>(`/matches/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      set({ suggestions: get().suggestions.map((s) => (s.id === id ? updated : s)) });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Update failed' });
    }
  },
}));
