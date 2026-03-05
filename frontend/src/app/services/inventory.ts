// Inventory service — mock implementation
// Replace mock logic with apiGet/apiPost/apiPut calls when backend is ready.

import type { InventoryItem, InventoryBatch, DispatchRecord, AmbulanceInventory } from '@/app/utils/mockData';
import {
  inventoryItems as mockItems,
  inventoryBatches as mockBatches,
  dispatchRecords as mockDispatchRecords,
  ambulanceInventories as mockAmbulanceInventories,
} from '@/app/utils/mockData';

let itemsStore = [...mockItems];
let batchesStore = [...mockBatches];
let dispatchStore = [...mockDispatchRecords];
let ambulanceInvStore = [...mockAmbulanceInventories];

let listeners: Array<() => void> = [];

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function onInventoryChange(fn: () => void) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export async function getInventoryItems(): Promise<InventoryItem[]> {
  return [...itemsStore];
}

export async function getInventoryItemById(id: string): Promise<InventoryItem | undefined> {
  return itemsStore.find((i) => i.id === id);
}

export async function getLowStockItems(): Promise<InventoryItem[]> {
  return itemsStore.filter((i) => i.currentStock <= i.minStock);
}

export async function restockItem(
  id: string,
  quantity: number
): Promise<InventoryItem | undefined> {
  const index = itemsStore.findIndex((i) => i.id === id);
  if (index === -1) return undefined;

  itemsStore[index] = {
    ...itemsStore[index],
    currentStock: itemsStore[index].currentStock + quantity,
    lastUpdated: new Date().toISOString(),
  };
  notifyListeners();
  return itemsStore[index];
}

export async function logUsage(
  itemId: string,
  quantity: number,
  incidentId?: string
): Promise<InventoryItem | undefined> {
  const index = itemsStore.findIndex((i) => i.id === itemId);
  if (index === -1) return undefined;

  itemsStore[index] = {
    ...itemsStore[index],
    currentStock: Math.max(0, itemsStore[index].currentStock - quantity),
    lastUpdated: new Date().toISOString(),
  };
  notifyListeners();
  return itemsStore[index];
}

export async function getBatches(): Promise<InventoryBatch[]> {
  return [...batchesStore];
}

export async function getDispatchRecords(): Promise<DispatchRecord[]> {
  return [...dispatchStore];
}

export async function getAmbulanceInventories(): Promise<AmbulanceInventory[]> {
  return [...ambulanceInvStore];
}

export async function getAmbulanceInventory(
  ambulanceId: string
): Promise<AmbulanceInventory | undefined> {
  return ambulanceInvStore.find((ai) => ai.ambulanceId === ambulanceId);
}
