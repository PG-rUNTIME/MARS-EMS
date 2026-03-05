// Dashboard service — mock implementation
// Replace mock logic with apiGet calls when backend is ready.

import type { DashboardStats } from '@/app/utils/mockData';
import {
  dashboardStats as mockStats,
  incidentTrendData as mockTrends,
  incidentTypeData as mockTypes,
  responseTimeData as mockResponseTimes,
} from '@/app/utils/mockData';

export async function getDashboardStats(): Promise<DashboardStats> {
  return { ...mockStats };
}

export async function getIncidentTrendData() {
  return [...mockTrends];
}

export async function getIncidentTypeData() {
  return [...mockTypes];
}

export async function getResponseTimeData() {
  return [...mockResponseTimes];
}
