import { apiGet, apiPost, apiPut } from './api';

export interface MedicalAidProvider {
  id: string;
  name: string;
  active: boolean;
}

export async function getMedicalAidProviders(): Promise<MedicalAidProvider[]> {
  return apiGet<MedicalAidProvider[]>('/medical-aids/');
}

export async function createMedicalAidProvider(
  id: string,
  name: string,
): Promise<MedicalAidProvider> {
  return apiPost<MedicalAidProvider>('/medical-aids/', { id, name });
}

export async function updateMedicalAidProvider(
  id: string,
  updates: { name?: string; active?: boolean },
): Promise<MedicalAidProvider> {
  return apiPut<MedicalAidProvider>(`/medical-aids/${id}`, updates);
}
