// Incident service — real API implementation
import type { Incident, IncidentStatus } from '@/app/utils/mockData';
import { apiGet, apiPost } from './api';

// Polling-based change notification (10s interval)
let pollingInterval: ReturnType<typeof setInterval> | null = null;
let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function onIncidentsChange(fn: () => void) {
  listeners.push(fn);

  // Start polling when first listener attaches
  if (!pollingInterval) {
    pollingInterval = setInterval(() => {
      notifyListeners();
    }, 10_000);
  }

  return () => {
    listeners = listeners.filter((l) => l !== fn);
    // Stop polling when no listeners remain
    if (listeners.length === 0 && pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
  };
}

export async function getIncidents(): Promise<Incident[]> {
  return apiGet<Incident[]>('/incidents');
}

export async function getIncidentById(id: string): Promise<Incident | undefined> {
  try {
    return await apiGet<Incident>(`/incidents/${id}`);
  } catch {
    return undefined;
  }
}

export async function getIncidentsByStatus(status: IncidentStatus): Promise<Incident[]> {
  return apiGet<Incident[]>(`/incidents?status=${status}`);
}

export async function getCompletedIncidents(): Promise<Incident[]> {
  return apiGet<Incident[]>('/incidents?status=completed');
}

export async function createIncident(data: Omit<Incident, 'id' | 'timeline'> & Record<string, any>): Promise<Incident> {
  const isTransfer = data.incidentCategory === 'transfer';
  const endpoint = isTransfer ? '/incidents/transfer' : '/incidents';

  const payload: Record<string, any> = {
    type: data.type,
    priority: data.priority,
    location: data.location,
    patientInfo: data.patientInfo,
    description: data.description,
    notes: data.notes || '',
    caller: data.caller,
    callerAnonymous: data.callerAnonymous ?? false,
    callerPhoneUnavailableReason: data.callerPhoneUnavailableReason,
    paymentMethod: data.paymentMethod,
    medicalAidProviderId: data.medicalAidProviderId,
    medicalAidMembership: data.medicalAidMembership,
    policeRequired: data.policeRequired ?? false,
    fireRequired: data.fireRequired ?? false,
    preauthRequired: data.preauthRequired ?? false,
    preauthCode: data.preauthCode ?? null,
    isMci: data.isMci ?? false,
    mciEstimatedCount: data.mciEstimatedCount ?? null,
    mciTriageCategories: data.mciTriageCategories ?? null,
    patients: data.patients,
  };

  if (isTransfer) {
    payload.transferFromHospitalId = data.transferFromHospitalId;
    payload.transferToHospitalId = data.transferToHospitalId;
    payload.transferType = data.transferType;
    payload.bookingDatetime = data.bookingDatetime;
    payload.bookingConfirmed = data.bookingConfirmed ?? false;
    payload.bookingConfirmedBy = data.bookingConfirmedBy;
  }

  const incident = await apiPost<Incident>(endpoint, payload);
  notifyListeners();
  return incident;
}

export async function updateIncidentStatus(
  id: string,
  status: IncidentStatus,
  user: string,
  reason?: string
): Promise<Incident | undefined> {
  try {
    const incident = await apiPost<Incident>(`/incidents/${id}/status`, { status, user, reason });
    notifyListeners();
    return incident;
  } catch {
    return undefined;
  }
}

export async function dispatchAmbulance(
  incidentId: string,
  ambulanceId: string,
  crew: string[],
  dispatcherName: string
): Promise<Incident | undefined> {
  try {
    const incident = await apiPost<Incident>(`/incidents/${incidentId}/dispatch`, {
      ambulance_id: ambulanceId,
      crew_ids: crew,
      dispatcher_name: dispatcherName,
    });
    notifyListeners();
    return incident;
  } catch {
    return undefined;
  }
}

export interface HandoverData {
  facility: string;
  receivingClinician: string;
  clinicianRole?: string;
  handoverTime: string;
  patientConditionOnHandover: string;
  handoverNotes?: string;
  driverName?: string;
}

export async function reassignAmbulance(
  incidentId: string,
  ambulanceId: string,
  crewIds: string[],
  dispatcherName: string
): Promise<Incident | undefined> {
  try {
    const incident = await apiPost<Incident>(`/incidents/${incidentId}/reassign`, {
      ambulance_id: ambulanceId,
      crew_ids: crewIds,
      dispatcher_name: dispatcherName,
    });
    notifyListeners();
    return incident;
  } catch {
    return undefined;
  }
}

export async function submitHandover(
  incidentId: string,
  data: HandoverData
): Promise<Incident | undefined> {
  try {
    const incident = await apiPost<Incident>(`/incidents/${incidentId}/handover`, data);
    notifyListeners();
    return incident;
  } catch {
    return undefined;
  }
}

export async function attachPatientCareReport(
  incidentId: string,
  pcr: Incident['patientCareReport']
): Promise<Incident | undefined> {
  try {
    const incident = await apiPost<Incident>(`/incidents/${incidentId}/pcr`, pcr);
    notifyListeners();
    return incident;
  } catch {
    return undefined;
  }
}
