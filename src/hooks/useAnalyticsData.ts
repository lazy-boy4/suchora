"use client";

import { useQuery } from "@tanstack/react-query";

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

interface AnalyticsApiPayload {
  kpi: KPIData;
  revenueData: RevenueData[];
  topProducts: TopProduct[];
  demographics: DemographicData[];
  trafficSources: DemographicData[];
  dailyOrders: DailyOrderData[];
}

const emptyAnalytics: AnalyticsApiPayload = {
  kpi: {
    totalRevenue: 0,
    revenueChange: 0,
    totalOrders: 0,
    ordersChange: 0,
    newCustomers: 0,
    customersChange: 0,
    avgOrderValue: 0,
    aovChange: 0,
  },
  revenueData: [],
  topProducts: [],
  demographics: [],
  trafficSources: [],
  dailyOrders: [],
};

async function fetchAdminAnalytics(timeRange: string): Promise<AnalyticsApiPayload> {
  try {
    const res = await fetch(`/api/admin/analytics?range=${encodeURIComponent(timeRange)}`, {
      credentials: "include",
    });
    if (!res.ok) return emptyAnalytics;
    const body = (await res.json()) as { success?: boolean; data?: AnalyticsApiPayload };
    return body.data ?? emptyAnalytics;
  } catch {
    return emptyAnalytics;
  }
}

export const useAnalyticsOverview = (timeRange: string) =>
  useQuery({
    queryKey: ["analytics", "overview", timeRange],
    queryFn: () => fetchAdminAnalytics(timeRange),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

export const useRevenueData = (timeRange: string) => {
  const q = useAnalyticsOverview(timeRange);
  return { ...q, data: q.data?.revenueData ?? [] };
};

export const useTopProducts = (timeRange: string) => {
  const q = useAnalyticsOverview(timeRange);
  return { ...q, data: q.data?.topProducts ?? [] };
};

export const useCustomerDemographics = () => {
  const q = useAnalyticsOverview("12m");
  return { ...q, data: q.data?.demographics ?? [] };
};

export const useTrafficSources = () => {
  const q = useAnalyticsOverview("12m");
  return { ...q, data: q.data?.trafficSources ?? [] };
};

export const useDailyOrders = () => {
  const q = useAnalyticsOverview("30d");
  return { ...q, data: q.data?.dailyOrders ?? [] };
};

export const useKPIData = (timeRange: string) => {
  const q = useAnalyticsOverview(timeRange);
  return { ...q, data: q.data?.kpi ?? emptyAnalytics.kpi };
};
