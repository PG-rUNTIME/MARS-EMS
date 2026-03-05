// Bases service — mock implementation
// Replace mock logic with apiGet/apiPost/apiPut calls when backend is ready.

import type { BaseLocation } from '@/app/utils/mockData';
import { baseLocations as mockBases } from '@/app/utils/mockData';

let basesStore = [...mockBases];

export async function getBases(): Promise<BaseLocation[]> {
  return [...basesStore];
}

export async function getBaseById(id: string): Promise<BaseLocation | undefined> {
  return basesStore.find((b) => b.id === id);
}

export async function createBase(data: Omit<BaseLocation, 'id'>): Promise<BaseLocation> {
  const base: BaseLocation = {
    ...data,
    id: `BASE${String(basesStore.length + 1).padStart(3, '0')}`,
  };
  basesStore = [...basesStore, base];
  return base;
}

export async function updateBase(
  id: string,
  data: Partial<BaseLocation>
): Promise<BaseLocation | undefined> {
  const index = basesStore.findIndex((b) => b.id === id);
  if (index === -1) return undefined;

  basesStore[index] = { ...basesStore[index], ...data };
  return basesStore[index];
}
