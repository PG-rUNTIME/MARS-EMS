// Ambulance service — real API implementation
import type { Ambulance, AmbulanceStatus } from '@/app/utils/mockData';
import { apiGet, apiPut } from './api';

let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function onAmbulancesChange(fn: () => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export async function getAmbulances(): Promise<Ambulance[]> {
  return apiGet<Ambulance[]>('/ambulances');
}

export interface AmbulanceGPS {
  ambulanceId: string;
  callSign: string;
  lat: number;
  lng: number;
  speed?: number;
  heading?: number;
  lastUpdated?: string;
}

export async function getAmbulanceLocations(): Promise<AmbulanceGPS[]> {
  return apiGet<AmbulanceGPS[]>('/ambulances/locations');
}

export async function getAmbulanceById(id: string): Promise<Ambulance | undefined> {
  try {
    return await apiGet<Ambulance>(`/ambulances/${id}`);
  } catch {
    return undefined;
  }
}

export async function getAvailableAmbulances(): Promise<Ambulance[]> {
  return apiGet<Ambulance[]>('/ambulances?status=available');
}

export interface AmbulanceRecommendation {
  id: string;
  callSign: string;
  status: string;
  base: string;
  distanceKm: number | null;
  hasGps: boolean;
  recommended: boolean;
  lastGpsUpdate: string | null;
}

export async function getRecommendedAmbulances(
  lat: number,
  lng: number
): Promise<AmbulanceRecommendation[]> {
  return apiGet<AmbulanceRecommendation[]>(
    `/ambulances/recommend?incident_lat=${lat}&incident_lng=${lng}`
  );
}

export async function updateAmbulanceStatus(
  id: string,
  status: AmbulanceStatus
): Promise<Ambulance | undefined> {
  try {
    const ambulance = await apiPut<Ambulance>(`/ambulances/${id}/status`, { status });
    notifyListeners();
    return ambulance;
  } catch {
    return undefined;
  }
}

export async function assignCrewToAmbulance(
  ambulanceId: string,
  crewIds: string[]
): Promise<Ambulance | undefined> {
  try {
    const ambulance = await apiPut<Ambulance>(`/ambulances/${ambulanceId}/crew`, {
      crew_ids: crewIds,
    });
    notifyListeners();
    return ambulance;
  } catch {
    return undefined;
  }
}
