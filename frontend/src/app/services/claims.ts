// Claims service — real API implementation
import { apiGet, apiPatch, apiPost, apiPut } from './api';

export type ClaimStatus = 'draft' | 'submitted' | 'pending' | 'approved' | 'paid' | 'disputed' | 'rejected' | 'cancelled';

export interface Claim {
  id: string;
  incidentId?: string;
  patientNumber: number;
  patientName?: string;
  provider: string;
  membershipNumber?: string;
  amount?: number;
  currency: string;
  status: ClaimStatus;
  submittedDate?: string;
  submittedBy?: string;
  externalRef?: string;
  preauthCode?: string;
  notes?: string;
  documents: string[];
  auditLog: Array<{ time: string; action: string; user: string; notes?: string }>;
  tenantId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimStats {
  total: number;
  byStatus: Record<string, number>;
  totalValue: number;
  pendingValue: number;
  thisWeek: number;
}

export interface CreateClaimData {
  incidentId?: string;
  patientNumber?: number;
  patientName?: string;
  provider?: string;
  membershipNumber?: string;
  amount?: number;
  currency?: string;
  preauthCode?: string;
  notes?: string;
  documents?: string[];
}

export interface UpdateClaimData {
  patientName?: string;
  membershipNumber?: string;
  provider?: string;
  amount?: number;
  notes?: string;
  preauthCode?: string;
  documents?: string[];
}

let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function onClaimsChange(fn: () => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export async function getClaims(filters?: {
  status?: ClaimStatus;
  provider?: string;
  incidentId?: string;
  page?: number;
  limit?: number;
}): Promise<Claim[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.provider) params.set('provider', filters.provider);
  if (filters?.incidentId) params.set('incident_id', filters.incidentId);
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.limit) params.set('limit', String(filters.limit));
  const qs = params.toString();
  return apiGet<Claim[]>(`/claims${qs ? `?${qs}` : ''}`);
}

export async function getClaimById(id: string): Promise<Claim | undefined> {
  try {
    return await apiGet<Claim>(`/claims/${id}`);
  } catch {
    return undefined;
  }
}

export async function getClaimsByIncident(incidentId: string): Promise<Claim[]> {
  return getClaims({ incidentId });
}

export async function createClaim(data: CreateClaimData): Promise<Claim> {
  const claim = await apiPost<Claim>('/claims', data);
  notifyListeners();
  return claim;
}

export async function updateClaim(id: string, data: UpdateClaimData): Promise<Claim | undefined> {
  try {
    const claim = await apiPatch<Claim>(`/claims/${id}`, data);
    notifyListeners();
    return claim;
  } catch {
    return undefined;
  }
}

export async function updateClaimStatus(id: string, status: ClaimStatus, notes?: string): Promise<Claim | undefined> {
  try {
    const claim = await apiPut<Claim>(`/claims/${id}/status`, { status, notes });
    notifyListeners();
    return claim;
  } catch {
    return undefined;
  }
}

export async function approveClaim(id: string, notes?: string): Promise<Claim | undefined> {
  return updateClaimStatus(id, 'approved', notes);
}

export async function rejectClaim(id: string, notes?: string): Promise<Claim | undefined> {
  return updateClaimStatus(id, 'rejected', notes);
}

export async function submitClaimToHealth263(id: string): Promise<Claim | undefined> {
  try {
    const claim = await apiPost<Claim>(`/claims/${id}/submit`, {});
    notifyListeners();
    return claim;
  } catch {
    return undefined;
  }
}

export async function checkClaimStatus(id: string): Promise<{ status: string; message?: string; externalRef?: string } | undefined> {
  try {
    return await apiGet(`/claims/${id}/status-check`);
  } catch {
    return undefined;
  }
}

export async function getClaimStats(): Promise<ClaimStats> {
  return apiGet<ClaimStats>('/claims/stats');
}

export async function reassignClaim(id: string, _newOfficerId: string): Promise<Claim | undefined> {
  return updateClaimStatus(id, 'pending');
}
