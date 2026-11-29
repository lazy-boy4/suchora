import { useQuery } from "@tanstack/react-query";

/**
 * Analytics data types and fetching hooks
 * Using React Query for caching, refetching, and loading states
 */

export interface RevenueData {
  month: string;
  revenue: number;
  orders: number;
  customers: number;
}

export interface TopProduct {
  name: string;
  sales: number;
  revenue: number;
}

export interface DemographicData {
  name: string;
  value: number;
  fill: string;
}

export interface DailyOrderData {
  day: string;
  orders: number;
  returns: number;
}

export interface KPIData {
  totalRevenue: number;
  revenueChange: number;
  totalOrders: number;
  ordersChange: number;
  newCustomers: number;
  customersChange: number;
  avgOrderValue: number;
  aovChange: number;
}

// Empty fallback fetchers until backend analytics endpoints are connected
const fetchRevenueData = async (): Promise<RevenueData[]> => [];

const fetchTopProducts = async (): Promise<TopProduct[]> => [];

const fetchCustomerDemographics = async (): Promise<DemographicData[]> => [];

const fetchTrafficSources = async (): Promise<DemographicData[]> => [];

const fetchDailyOrders = async (): Promise<DailyOrderData[]> => [];

const fetchKPIData = async (): Promise<KPIData> => ({
  totalRevenue: 0,
  revenueChange: 0,
  totalOrders: 0,
  ordersChange: 0,
  newCustomers: 0,
  customersChange: 0,
  avgOrderValue: 0,
  aovChange: 0,
});

// React Query hooks with auto-refresh
export const useRevenueData = (timeRange: string) => {
  return useQuery({
    queryKey: ["analytics", "revenue", timeRange],
    queryFn: fetchRevenueData,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
};

export const useTopProducts = (timeRange: string) => {
  return useQuery({
    queryKey: ["analytics", "topProducts", timeRange],
    queryFn: fetchTopProducts,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
};

export const useCustomerDemographics = () => {
  return useQuery({
    queryKey: ["analytics", "demographics"],
    queryFn: fetchCustomerDemographics,
    staleTime: 5 * 60 * 1000, // 5 minutes - demographics change less frequently
    refetchInterval: 5 * 60 * 1000,
  });
};

export const useTrafficSources = () => {
  return useQuery({
    queryKey: ["analytics", "trafficSources"],
    queryFn: fetchTrafficSources,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
};

export const useDailyOrders = () => {
  return useQuery({
    queryKey: ["analytics", "dailyOrders"],
    queryFn: fetchDailyOrders,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
};

export const useKPIData = (timeRange: string) => {
  return useQuery({
    queryKey: ["analytics", "kpi", timeRange],
    queryFn: fetchKPIData,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
};
