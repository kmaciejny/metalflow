import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

interface SupplyDemand {
  supply: { totalTons: number; materials: number; warehouses: number };
  demand: { totalTons: number; trades: number; totalValue: number };
  supplyDemandRatio: number;
  marketCondition: string;
}

interface PriceAnalysis {
  materialFilter: string;
  sampleSize: number;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  spread: number;
  materials: Array<{ material: string; price: number; quantity: number }>;
}

export interface MarketReport {
  id: string;
  title: string;
  frequency: string;
  summary: string;
  data: {
    avgPricePerTon: number;
    totalSupply: number;
    totalDemand: number;
    topMaterials: Array<{ name: string; quantity: number; avgPrice: number }>;
    supplyByMaterial: Record<string, number>;
    demandByRegion: Record<string, number>;
  };
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

interface MarketStore {
  supplyDemand: SupplyDemand | null;
  priceAnalysis: PriceAnalysis | null;
  reports: MarketReport[];
  loading: boolean;
  error: string | null;
  fetchSupplyDemand: () => Promise<void>;
  fetchPriceAnalysis: (material?: string) => Promise<void>;
  fetchReports: () => Promise<void>;
  generateReport: (frequency: string) => Promise<void>;
}

export const useMarketStore = create<MarketStore>((set) => ({
  supplyDemand: null,
  priceAnalysis: null,
  reports: [],
  loading: false,
  error: null,

  fetchSupplyDemand: async () => {
    set({ loading: true, error: null });
    try {
      const data = await apiFetch<SupplyDemand>('/market/supply-demand');
      set({ supplyDemand: data, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch', loading: false });
    }
  },

  fetchPriceAnalysis: async (material?: string) => {
    try {
      const query = material ? `?material=${encodeURIComponent(material)}` : '';
      const data = await apiFetch<PriceAnalysis>(`/market/prices${query}`);
      set({ priceAnalysis: data });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch prices' });
    }
  },

  fetchReports: async () => {
    try {
      const reports = await apiFetch<MarketReport[]>('/market/reports');
      set({ reports });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch reports' });
    }
  },

  generateReport: async (frequency: string) => {
    set({ loading: true });
    try {
      await apiFetch('/market/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ frequency }),
      });
      // Refresh reports list
      const reports = await apiFetch<MarketReport[]>('/market/reports');
      set({ reports, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to generate report', loading: false });
    }
  },
}));
