// Bases service — real API implementation
import { apiGet, apiPost, apiPut } from './api';

export interface BaseLocation {
  id: string;
  name: string;
  city?: string;
  address?: string;
  phone?: string;
  active: boolean;
}

export async function getBases(): Promise<BaseLocation[]> {
  return apiGet<BaseLocation[]>('/bases');
}

export async function getBaseById(id: string): Promise<BaseLocation | undefined> {
  try {
    return await apiGet<BaseLocation>(`/bases/${id}`);
  } catch {
    return undefined;
  }
}

export async function createBase(data: Omit<BaseLocation, 'id'>): Promise<BaseLocation> {
  return apiPost<BaseLocation>('/bases', data);
}

export async function updateBase(id: string, data: Partial<BaseLocation>): Promise<BaseLocation | undefined> {
  try {
    return await apiPut<BaseLocation>(`/bases/${id}`, data);
  } catch {
    return undefined;
  }
}
