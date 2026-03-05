// Crews service — real API implementation
import type { CrewStatus } from '@/app/utils/mockData';
import { apiGet, apiPost, apiPut } from './api';

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  qualification: string;
  status: CrewStatus;
  phone: string;
  email: string;
  base: string;
  assignedAmbulance?: string;
}

let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function onCrewsChange(fn: () => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export async function getCrewMembers(): Promise<CrewMember[]> {
  return apiGet<CrewMember[]>('/crews');
}

export async function getCrewMemberById(id: string): Promise<CrewMember | undefined> {
  try {
    return await apiGet<CrewMember>(`/crews/${id}`);
  } catch {
    return undefined;
  }
}

export async function getAvailableCrew(): Promise<CrewMember[]> {
  return apiGet<CrewMember[]>('/crews/available');
}

export async function addCrewMember(data: Omit<CrewMember, 'id'>): Promise<CrewMember> {
  const member = await apiPost<CrewMember>('/crews', {
    name: data.name,
    role: data.role,
    qualification: data.qualification,
    phone: data.phone,
    email: data.email,
    base: data.base,
  });
  notifyListeners();
  return member;
}

export async function updateCrewStatus(
  id: string,
  status: CrewStatus
): Promise<CrewMember | undefined> {
  try {
    const member = await apiPut<CrewMember>(`/crews/${id}/status`, { status });
    notifyListeners();
    return member;
  } catch {
    return undefined;
  }
}

export async function assignToAmbulance(
  crewId: string,
  ambulanceId: string
): Promise<CrewMember | undefined> {
  try {
    const member = await apiPut<CrewMember>(`/crews/${crewId}/ambulance`, {
      ambulance_id: ambulanceId,
    });
    notifyListeners();
    return member;
  } catch {
    return undefined;
  }
}

export async function unassignFromAmbulance(crewId: string): Promise<CrewMember | undefined> {
  try {
    const member = await apiPut<CrewMember>(`/crews/${crewId}/ambulance`, {
      ambulance_id: null,
    });
    notifyListeners();
    return member;
  } catch {
    return undefined;
  }
}
