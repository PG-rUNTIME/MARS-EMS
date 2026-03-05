import { apiGet, apiPost } from './api';

export interface Hospital {
  id: string;
  name: string;
  city: string;
  province?: string;
  address?: string;
  phone?: string;
  emergencyPhone?: string;
  type: string;
  lat?: number;
  lng?: number;
}

export async function getHospitals(city?: string, type?: string): Promise<Hospital[]> {
  const params = new URLSearchParams();
  if (city) params.set('city', city);
  if (type) params.set('type', type);
  const query = params.toString() ? `?${params.toString()}` : '';
  return apiGet<Hospital[]>(`/hospitals${query}`);
}

export interface EscalationPayload {
  escalated_to: 'supervisor' | 'police' | 'fire';
  reason: string;
}

export interface EscalationRecord {
  id: string;
  incident_id: string;
  escalated_to: string;
  contact?: string;
  reason: string;
  notified_at: string;
  notes?: string;
}

export async function submitEscalation(
  incidentId: string,
  payload: EscalationPayload
): Promise<EscalationRecord> {
  return apiPost<EscalationRecord>(`/incidents/${incidentId}/escalate`, payload);
}

export async function getEscalations(incidentId: string): Promise<EscalationRecord[]> {
  return apiGet<EscalationRecord[]>(`/incidents/${incidentId}/escalations`);
}
