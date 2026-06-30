// Dashboard service — real API implementation
import { apiGet } from './api';

export interface DashboardStats {
  activeIncidents: number;
  availableAmbulances: number;
  claimsPending: number;
  claimsThisWeek: number;
  totalIncidentsToday: number;
  dispatchedAmbulances: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return apiGet<DashboardStats>('/dashboard/stats');
}

// Chart data remains computed client-side from incidents (no dedicated backend endpoint needed)
export async function getIncidentTrendData() {
  return [];
}

export async function getIncidentTypeData() {
  return [];
}

export async function getResponseTimeData() {
  return [];
}
