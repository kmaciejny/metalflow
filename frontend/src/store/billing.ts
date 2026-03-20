import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface Plan {
  id: string;
  name: string;
  stripePriceId: string | null;
  priceMonthly: number;
  features: string[];
  createdAt: string;
}

interface Subscription {
  plan: Plan;
  status: string;
}

interface BillingStore {
  plans: Plan[];
  subscription: Subscription | null;
  loading: boolean;
  error: string | null;
  fetchPlans: () => Promise<void>;
  fetchSubscription: () => Promise<void>;
  subscribe: (planId: string) => Promise<void>;
}

export const useBillingStore = create<BillingStore>((set) => ({
  plans: [],
  subscription: null,
  loading: false,
  error: null,

  fetchPlans: async () => {
    set({ loading: true, error: null });
    try {
      const plans = await apiFetch<Plan[]>('/billing/plans');
      set({ plans, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch plans', loading: false });
    }
  },

  fetchSubscription: async () => {
    try {
      const subscription = await apiFetch<Subscription>('/billing/subscription');
      set({ subscription });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to fetch subscription' });
    }
  },

  subscribe: async (planId: string) => {
    set({ loading: true, error: null });
    try {
      await apiFetch('/billing/subscribe', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      });
      // Refresh subscription
      const subscription = await apiFetch<Subscription>('/billing/subscription');
      set({ subscription, loading: false });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Subscribe failed', loading: false });
    }
  },
}));
