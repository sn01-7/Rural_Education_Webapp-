import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DashboardCache {
  subjectProgress: unknown[];
  overall: unknown;
  cachedAt: number;
}

interface NetworkState {
  isOnline: boolean;
  isLowBandwidth: boolean;
  effectiveType: string;
  dashboardCache: DashboardCache | null;
  setNetworkStatus: (status: { isOnline: boolean; isLowBandwidth: boolean; effectiveType: string }) => void;
  setOnline: (online: boolean) => void;
  setDashboardCache: (cache: DashboardCache) => void;
}

export const useNetworkStore = create<NetworkState>()(
  persist(
    (set) => ({
      isOnline: navigator.onLine,
      isLowBandwidth: false,
      effectiveType: '4g',
      dashboardCache: null,
      setNetworkStatus: (status) => set(status),
      setOnline: (online) => set({ isOnline: online }),
      setDashboardCache: (cache) => set({ dashboardCache: cache }),
    }),
    {
      name: 'edulearn-network',
      partialize: (state) => ({ dashboardCache: state.dashboardCache }),
    }
  )
);
