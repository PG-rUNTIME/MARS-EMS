// Inventory service — real API implementation
import { apiGet, apiPost, apiPut } from './api';

export interface InventoryItem {
  id: string;
  name: string;
  category?: string;
  unit?: string;
  minStock: number;
  description?: string;
  active: boolean;
  tenantId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryBatch {
  id: string;
  itemId: string;
  itemName?: string;
  baseId?: string;
  baseName?: string;
  quantity: number;
  batchNumber?: string;
  expiryDate?: string;
  supplier?: string;
  costPerUnit?: number;
  receivedDate?: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemName?: string;
  movementType: string;
  quantity: number;
  fromLocation?: string;
  toLocation?: string;
  incidentId?: string;
  ambulanceId?: string;
  notes?: string;
  performedBy?: string;
  createdAt: string;
}

export interface TransferRequest {
  id: string;
  itemId: string;
  itemName?: string;
  fromLocation: string;
  toLocation: string;
  quantity: number;
  status: string;
  requestedBy?: string;
  approvedBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryStats {
  totalItems: number;
  lowStockItems: number;
  expiringItems: number;
  totalMovementsToday: number;
  pendingTransfers: number;
}

export interface Batch {
  batchId: string;
  itemId: string;
  expiryDate: string;
  quantity: number;
}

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
  return apiGet<InventoryItem[]>('/inventory/items');
}

export async function getInventoryItemById(id: string): Promise<InventoryItem | undefined> {
  try {
    return await apiGet<InventoryItem>(`/inventory/items/${id}`);
  } catch {
    return undefined;
  }
}

export async function getLowStockItems(): Promise<InventoryItem[]> {
  return apiGet<InventoryItem[]>('/inventory/items/low-stock');
}

export async function createInventoryItem(data: Partial<InventoryItem>): Promise<InventoryItem> {
  const item = await apiPost<InventoryItem>('/inventory/items', data);
  notifyListeners();
  return item;
}

export async function updateInventoryItem(id: string, data: Partial<InventoryItem>): Promise<InventoryItem> {
  const item = await apiPut<InventoryItem>(`/inventory/items/${id}`, data);
  notifyListeners();
  return item;
}

export async function getBatches(itemId?: string): Promise<Batch[]> {
  const qs = itemId ? `?item_id=${itemId}` : '';
  return apiGet<Batch[]>(`/inventory/batches${qs}`);
}

export async function getExpiringBatches(daysAhead = 30): Promise<InventoryBatch[]> {
  return apiGet<InventoryBatch[]>(`/inventory/batches/expiring?days=${daysAhead}`);
}

export async function restockItem(itemId: string, quantity: number, batchData?: Partial<InventoryBatch>): Promise<void> {
  await apiPost('/inventory/batches', { itemId, quantity, ...batchData });
  notifyListeners();
}

export async function getMovements(filters?: { itemId?: string; type?: string; limit?: number }): Promise<InventoryMovement[]> {
  const params = new URLSearchParams();
  if (filters?.itemId) params.set('item_id', filters.itemId);
  if (filters?.type) params.set('movement_type', filters.type);
  if (filters?.limit) params.set('limit', String(filters.limit));
  const qs = params.toString();
  return apiGet<InventoryMovement[]>(`/inventory/movements${qs ? `?${qs}` : ''}`);
}

export async function logUsage(itemId: string, quantity: number, incidentId?: string, ambulanceId?: string, notes?: string): Promise<void> {
  await apiPost('/inventory/movements', {
    itemId,
    quantity,
    movementType: 'issue',
    incidentId,
    ambulanceId,
    notes,
  });
  notifyListeners();
}

export async function getTransferRequests(status?: string): Promise<TransferRequest[]> {
  const qs = status ? `?status=${status}` : '';
  return apiGet<TransferRequest[]>(`/inventory/transfers${qs}`);
}

export async function createTransferRequest(data: Partial<TransferRequest>): Promise<TransferRequest> {
  const req = await apiPost<TransferRequest>('/inventory/transfers', data);
  notifyListeners();
  return req;
}

export async function approveTransfer(id: string): Promise<TransferRequest> {
  const req = await apiPut<TransferRequest>(`/inventory/transfers/${id}/approve`, {});
  notifyListeners();
  return req;
}

export async function rejectTransfer(id: string, notes?: string): Promise<TransferRequest> {
  const req = await apiPut<TransferRequest>(`/inventory/transfers/${id}/reject`, { notes });
  notifyListeners();
  return req;
}

export async function getInventoryStats(): Promise<InventoryStats> {
  return apiGet<InventoryStats>('/inventory/stats');
}

// Legacy compat shims used by older components (InventoryDispatch, AmbulanceInventory)
export async function getDispatchRecords() {
  return apiGet<unknown[]>('/inventory/movements?movement_type=issue').catch(() => []);
}

export async function getAmbulanceInventories() {
  return apiGet<unknown[]>('/inventory/ambulance-stock').catch(() => []);
}

export async function getAmbulanceInventory(ambulanceId: string) {
  return apiGet<unknown>(`/inventory/ambulance-stock/${ambulanceId}`).catch(() => undefined);
}

// ─── Extended inventory workflow API (used by hub, bases, jump bags, reports) ───

export interface BaseLocation {
  id: string;
  name: string;
  code: string;
  city: string;
  region: string;
  status: string;
}

export interface BaseItem {
  itemId: string;
  quantity: number;
  lastUpdated: string;
}

export interface AmbulanceLite {
  id: string;
  callSign: string;
  base: string;
  status: string;
}

export interface HolderItem {
  itemId: string;
  quantity: number;
  lastUpdated: string;
}

export interface JumpBag {
  id: string;
  name: string;
  base: string;
  status: string;
}

export type JumpBagItem = HolderItem;

export interface TransferRequestOut {
  id: string;
  itemId: string;
  expiryDate: string;
  quantity: number;
  sourceType: string;
  sourceId: string | null;
  destinationType: string;
  destinationId: string;
  status: string;
  requestedAt: string;
  requestedBy: string | null;
  decidedAt?: string | null;
  approvedBy?: string | null;
  notes?: string | null;
}

export interface StockHistoryRow {
  kind: string;
  itemId: string;
  itemName: string;
  startQty: number;
  endQty: number;
  transferIn: number;
  transferOut: number;
  procurementIn: number;
  usageOut: number;
  disposalOut: number;
}

export interface StockHistoryUsage {
  itemId: string;
  itemName: string;
  quantity: number;
  holderLabel: string;
  incidentId?: string;
}

export interface StockHistoryDisposed {
  itemId: string;
  itemName: string;
  quantity: number;
  holderLabel: string;
  reason?: string;
}

export interface StockHistoryReport {
  rows: StockHistoryRow[];
  usage: StockHistoryUsage[];
  disposed: StockHistoryDisposed[];
}

export async function getBases(): Promise<BaseLocation[]> {
  return apiGet<BaseLocation[]>('/inventory/bases');
}

export async function getBaseItems(baseId: string): Promise<BaseItem[]> {
  return apiGet<BaseItem[]>(`/inventory/bases/${baseId}/items`);
}

export async function getAmbulances(): Promise<AmbulanceLite[]> {
  return apiGet<AmbulanceLite[]>('/inventory/ambulances');
}

export async function getAmbulanceItems(ambulanceId: string): Promise<HolderItem[]> {
  return apiGet<HolderItem[]>(`/inventory/ambulances/${ambulanceId}/items`);
}

export async function getJumpBags(): Promise<JumpBag[]> {
  return apiGet<JumpBag[]>('/inventory/jump-bags');
}

export async function getJumpBagItems(jumpBagId: string): Promise<JumpBagItem[]> {
  return apiGet<JumpBagItem[]>(`/inventory/jump-bags/${jumpBagId}/items`);
}

export async function listTransferRequests(status = 'pending'): Promise<TransferRequestOut[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiGet<TransferRequestOut[]>(`/inventory/transfer-requests${qs}`);
}

export async function submitTransferRequest(data: {
  itemId: string;
  expiryDate: string;
  quantity: number;
  sourceType: string;
  sourceId?: string | null;
  destinationType: string;
  destinationId: string;
  notes?: string;
}): Promise<TransferRequestOut> {
  const req = await apiPost<TransferRequestOut>('/inventory/transfer-requests', data);
  notifyListeners();
  return req;
}

export async function approveTransferRequest(requestId: string): Promise<Batch[]> {
  const batches = await apiPost<Batch[]>(`/inventory/transfer-requests/${requestId}/approve`, {});
  notifyListeners();
  return batches;
}

export async function rejectTransferRequest(requestId: string, notes?: string): Promise<TransferRequestOut> {
  const req = await apiPost<TransferRequestOut>(`/inventory/transfer-requests/${requestId}/reject`, { notes });
  notifyListeners();
  return req;
}

export async function getStockHistoryReport(params: {
  start: string;
  end: string;
  includeWarehouse?: boolean;
  includeBases?: boolean;
  includeAmbulances?: boolean;
  includeJumpBags?: boolean;
}): Promise<StockHistoryReport> {
  const search = new URLSearchParams({
    start: params.start,
    end: params.end,
    includeWarehouse: String(params.includeWarehouse ?? true),
    includeBases: String(params.includeBases ?? true),
    includeAmbulances: String(params.includeAmbulances ?? true),
    includeJumpBags: String(params.includeJumpBags ?? true),
  });
  return apiGet<StockHistoryReport>(`/inventory/reports/stock-history?${search.toString()}`);
}
