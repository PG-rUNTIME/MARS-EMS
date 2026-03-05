// Claims service — mock implementation
// Replace mock logic with apiGet/apiPost/apiPut calls when backend is ready.

import type { Claim, ClaimStatus } from '@/app/utils/mockData';
import { claims as mockClaims } from '@/app/utils/mockData';

let claimsStore = [...mockClaims];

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

export async function getClaims(): Promise<Claim[]> {
  return [...claimsStore];
}

export async function getClaimById(id: string): Promise<Claim | undefined> {
  return claimsStore.find((c) => c.id === id);
}

export async function getClaimsByIncident(incidentId: string): Promise<Claim[]> {
  return claimsStore.filter((c) => c.incidentId === incidentId);
}

export async function createClaim(data: Omit<Claim, 'id'>): Promise<Claim> {
  const claim: Claim = {
    ...data,
    id: `CLM${String(claimsStore.length + 1).padStart(3, '0')}`,
  };
  claimsStore = [claim, ...claimsStore];
  notifyListeners();
  return claim;
}

export async function updateClaimStatus(
  id: string,
  status: ClaimStatus,
  notes?: string
): Promise<Claim | undefined> {
  const index = claimsStore.findIndex((c) => c.id === id);
  if (index === -1) return undefined;

  claimsStore[index] = {
    ...claimsStore[index],
    status,
    notes: notes || claimsStore[index].notes,
  };
  notifyListeners();
  return claimsStore[index];
}

export async function approveClaim(id: string, notes?: string): Promise<Claim | undefined> {
  return updateClaimStatus(id, 'approved', notes);
}

export async function rejectClaim(id: string, notes?: string): Promise<Claim | undefined> {
  return updateClaimStatus(id, 'rejected', notes);
}

export async function reassignClaim(
  id: string,
  newOfficerId: string
): Promise<Claim | undefined> {
  const index = claimsStore.findIndex((c) => c.id === id);
  if (index === -1) return undefined;

  claimsStore[index] = {
    ...claimsStore[index],
    submittedBy: newOfficerId,
  };
  notifyListeners();
  return claimsStore[index];
}
