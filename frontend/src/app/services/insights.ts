import { apiGet } from './api';

export interface InsightData {
  module: string;
  metrics: Record<string, unknown>;
  narrative?: string;
  cached: boolean;
  generatedAt: string;
}

export async function getDispatchInsights(forceRefresh = false): Promise<InsightData> {
  return apiGet<InsightData>(`/insights/dispatch${forceRefresh ? '?force_refresh=true' : ''}`);
}

export async function getClaimsInsights(forceRefresh = false): Promise<InsightData> {
  return apiGet<InsightData>(`/insights/claims${forceRefresh ? '?force_refresh=true' : ''}`);
}

export async function getInventoryInsights(forceRefresh = false): Promise<InsightData> {
  return apiGet<InsightData>(`/insights/inventory${forceRefresh ? '?force_refresh=true' : ''}`);
}

export async function getOverviewInsights(forceRefresh = false): Promise<InsightData> {
  return apiGet<InsightData>(`/insights/overview${forceRefresh ? '?force_refresh=true' : ''}`);
}
