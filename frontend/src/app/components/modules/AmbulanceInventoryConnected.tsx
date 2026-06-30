import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CalendarClock, Package, RefreshCw, Search, Truck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { AdjustStockDialog } from '@/app/components/modules/inventory/AdjustStockDialog';
import {
  getAmbulanceItems,
  getAmbulances,
  getBatches,
  getInventoryItems,
  type AmbulanceLite,
  type Batch,
  type HolderItem,
} from '@/app/services/inventory';
import type { InventoryItem } from '@/app/utils/mockData';

type Row = {
  itemId: string;
  itemName: string;
  category: string;
  unit: string;
  quantity: number;
  lastUpdated?: string;
};
type RiskLevel = 'red' | 'orange' | null;

export function AmbulanceInventoryConnected() {
  const USE_DEV_MOCK = import.meta.env.DEV;
  const [ambulances, setAmbulances] = useState<AmbulanceLite[]>([]);
  const [selectedAmbulanceId, setSelectedAmbulanceId] = useState<string | null>(null);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [batchesByItem, setBatchesByItem] = useState<Record<string, Batch[]>>({});
  const [isBatchesLoading, setIsBatchesLoading] = useState(false);
  const [batchesError, setBatchesError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);

  const selectedAmbulance = useMemo(
    () => ambulances.find((a) => a.id === selectedAmbulanceId) || null,
    [ambulances, selectedAmbulanceId]
  );

  async function load() {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [ambs, itemsTemplate] = await Promise.all([getAmbulances(), getInventoryItems()]);
      setAmbulances(ambs);
      setInventoryItems(itemsTemplate);
      const nextSelected = selectedAmbulanceId || ambs[0]?.id || null;
      setSelectedAmbulanceId(nextSelected);

      if (!nextSelected) {
        setRows([]);
        return;
      }

      const holderItems: HolderItem[] = await getAmbulanceItems(nextSelected);
      const itemById = new Map(itemsTemplate.map((i) => [i.id, i]));
      const merged: Row[] = holderItems
        .map((hi) => {
          const item = itemById.get(hi.itemId);
          if (!item) return null;
          return {
            itemId: hi.itemId,
            itemName: item.name,
            category: item.category,
            unit: item.unit,
            quantity: hi.quantity,
            lastUpdated: hi.lastUpdated,
          };
        })
        .filter((x): x is Row => Boolean(x))
        .sort((a, b) => a.itemName.localeCompare(b.itemName));
      setRows(merged);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load ambulance inventory');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedAmbulanceId) return;
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [holderItems, itemsTemplate] = await Promise.all([getAmbulanceItems(selectedAmbulanceId), getInventoryItems()]);
        setInventoryItems(itemsTemplate);
        const itemById = new Map(itemsTemplate.map((i) => [i.id, i]));
        const merged: Row[] = holderItems
          .map((hi) => {
            const item = itemById.get(hi.itemId);
            if (!item) return null;
            return {
              itemId: hi.itemId,
              itemName: item.name,
              category: item.category,
              unit: item.unit,
              quantity: hi.quantity,
              lastUpdated: hi.lastUpdated,
            };
          })
          .filter((x): x is Row => Boolean(x))
          .sort((a, b) => a.itemName.localeCompare(b.itemName));
        setRows(merged);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Failed to load ambulance inventory');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [selectedAmbulanceId]);

  useEffect(() => {
    if (!selectedAmbulanceId) return;
    if (!rows.length) {
      setBatchesByItem({});
      return;
    }

    // Load batches only for items that currently exist in this ambulance with qty > 0.
    (async () => {
      setIsBatchesLoading(true);
      setBatchesError(null);
      try {
        const itemIdsToFetch = rows.filter((r) => r.quantity > 0).map((r) => r.itemId);
        const uniqueItemIds = Array.from(new Set(itemIdsToFetch));
        if (!uniqueItemIds.length) {
          setBatchesByItem({});
          return;
        }

        const entries = await Promise.all(
          uniqueItemIds.map(async (itemId) => {
            const bs = await getBatches({ sourceType: 'ambulance', sourceId: selectedAmbulanceId, itemId });
            return [itemId, bs] as const;
          })
        );
        setBatchesByItem(Object.fromEntries(entries));
      } catch (e) {
        setBatchesByItem({});
        setBatchesError(e instanceof Error ? e.message : 'Failed to load expiry batches');
      } finally {
        setIsBatchesLoading(false);
      }
    })();
  }, [selectedAmbulanceId, rows]);

  const mockRows = useMemo<Row[]>(() => {
    if (!USE_DEV_MOCK || rows.length > 0) return [];
    const sample = inventoryItems.slice(0, 10);
    return sample.map((i, idx) => {
      const min = Math.max(1, i.minStock || 1);
      const qty = idx % 3 === 0 ? Math.max(0, min - 1) : idx % 3 === 1 ? Math.ceil(min * 1.5) : Math.ceil(min * 2.4);
      return { itemId: i.id, itemName: i.name, category: i.category, unit: i.unit, quantity: qty };
    });
  }, [USE_DEV_MOCK, rows.length, inventoryItems]);

  const mockBatchesByItem = useMemo<Record<string, Batch[]>>(() => {
    if (!mockRows.length) return {};
    return Object.fromEntries(
      mockRows.map((r, idx) => [
        r.itemId,
        [
          { batchId: `mock-a-${r.itemId}-1`, itemId: r.itemId, expiryDate: idx % 2 === 0 ? '2026-05-05' : '2026-05-28', quantity: Math.max(1, Math.floor(r.quantity / 2)) },
          { batchId: `mock-a-${r.itemId}-2`, itemId: r.itemId, expiryDate: '2026-06-20', quantity: Math.max(1, r.quantity - Math.max(1, Math.floor(r.quantity / 2))) },
        ],
      ]),
    );
  }, [mockRows]);

  const sourceRows = USE_DEV_MOCK && rows.length === 0 ? mockRows : rows;
  const sourceBatches = USE_DEV_MOCK && rows.length === 0 ? mockBatchesByItem : batchesByItem;
  const displayedRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return sourceRows;
    return sourceRows.filter((r) => r.itemName.toLowerCase().includes(q) || r.itemId.toLowerCase().includes(q));
  }, [sourceRows, searchTerm]);

  const totalUnits = useMemo(() => displayedRows.reduce((sum, r) => sum + r.quantity, 0), [displayedRows]);

  const itemById = useMemo(() => new Map(inventoryItems.map((i) => [i.id, i])), [inventoryItems]);

  const inventoryRiskRows = useMemo(() => {
    return displayedRows
      .map((r) => {
        const tmpl = itemById.get(r.itemId);
        const minStock = tmpl?.minStock ?? 0;
        const bs = (sourceBatches[r.itemId] || []).filter((b) => b.expiryDate !== '2099-12-31');
        const days = bs
          .map((b) => Math.floor((new Date(`${b.expiryDate}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
          .filter((d) => Number.isFinite(d) && d >= 0);
        const daysLeft = days.length ? Math.min(...days) : null;
        const veryLow = minStock > 0 && r.quantity <= minStock;
        const moderateLow = !veryLow && minStock > 0 && r.quantity <= Math.ceil(minStock * 2);
        const exp30 = daysLeft !== null && daysLeft <= 30;
        const exp60 = !exp30 && daysLeft !== null && daysLeft <= 60;
        const risk: RiskLevel = veryLow || exp30 ? 'red' : moderateLow || exp60 ? 'orange' : null;
        return { ...r, minStock, daysLeft, risk };
      })
      .sort((a, b) => a.itemName.localeCompare(b.itemName));
  }, [displayedRows, itemById, sourceBatches]);

  const lowStockRows = useMemo(() => inventoryRiskRows.filter((r) => r.minStock > 0 && r.quantity <= r.minStock), [inventoryRiskRows]);

  const expiringSoonRows = useMemo(() => {
    const todayMs = Date.now();
    const windowDays = 60;

    return displayedRows
      .filter((r) => r.quantity > 0)
      .map((r) => {
        const bs = (sourceBatches[r.itemId] || [])
          .filter((b) => b.expiryDate !== '2099-12-31')
          .map((b) => {
            const d = new Date(b.expiryDate + 'T00:00:00');
            return { b, d, daysLeft: Math.floor((d.getTime() - todayMs) / (1000 * 60 * 60 * 24)) };
          })
          .filter((x) => Number.isFinite(x.d.getTime()) && x.daysLeft >= 0 && x.daysLeft <= windowDays)
          .sort((a, b) => a.d.getTime() - b.d.getTime());

        if (!bs.length) return null;
        const closest = bs[0];
        const expiringQty = bs.reduce((sum, x) => sum + x.b.quantity, 0);
        return {
          itemId: r.itemId,
          itemName: r.itemName,
          closestExpiryDate: closest.b.expiryDate,
          daysLeft: closest.daysLeft,
          expiringQty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [displayedRows, sourceBatches]);

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ambulance Inventory</h1>
          <p className="text-gray-600 mt-1">View and manage inventory assigned to ambulances</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setIsAdjustOpen(true)} disabled={!selectedAmbulanceId}>
            Adjust Stock
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => void load()} disabled={isLoading}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Select Ambulance</CardTitle>
          <CardDescription>Choose an ambulance to view its stock</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {ambulances.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedAmbulanceId(a.id)}
                className={`p-4 border-2 rounded-lg text-left transition-all ${
                  selectedAmbulanceId === a.id ? 'border-red-600 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Truck className="h-5 w-5 text-red-600" />
                  <span className="font-bold">{a.callSign}</span>
                </div>
                <div className="text-xs text-gray-600">
                  <div>{a.base}</div>
                  <div className="mt-1 capitalize">{a.status.replace('_', ' ')}</div>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Items</CardTitle>
              <Package className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{displayedRows.length}</div>
            <p className="text-xs text-gray-500 mt-1">{selectedAmbulance ? `on ${selectedAmbulance.callSign}` : 'No ambulance selected'}</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Total Units</CardTitle>
              <Package className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{totalUnits}</div>
            <p className="text-xs text-gray-500 mt-1">sum of quantities</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-l-4 border-l-amber-600">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Low Stock
              </CardTitle>
              <span className="text-3xl font-bold text-amber-600">{lowStockRows.length}</span>
            </div>
            <CardDescription>At or below minimum stock</CardDescription>
            {batchesError ? <CardDescription className="text-red-600">{batchesError}</CardDescription> : null}
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Min</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading || isBatchesLoading ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : lowStockRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        No low stock items.
                      </TableCell>
                    </TableRow>
                  ) : (
                    lowStockRows.slice(0, 8).map((r) => (
                      <TableRow key={r.itemId} className={r.risk === 'red' ? 'bg-red-50' : r.risk === 'orange' ? 'bg-amber-50' : undefined}>
                        <TableCell>
                          <div className="font-medium text-gray-900">{r.itemName}</div>
                          <div className="text-xs text-gray-500">{r.itemId}</div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {r.quantity} <span className="text-xs text-gray-500 font-normal">{r.unit}</span>
                        </TableCell>
                        <TableCell className="text-right">{r.minStock}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-600">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-red-600" />
                Expiring Soon
              </CardTitle>
              <span className="text-3xl font-bold text-red-600">{expiringSoonRows.length}</span>
            </div>
            <CardDescription>Closest-expiry batches within 60 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Item</TableHead>
                    <TableHead>Closest Expiry</TableHead>
                    <TableHead className="text-right">Days</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading || isBatchesLoading ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : expiringSoonRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        No items expiring soon.
                      </TableCell>
                    </TableRow>
                  ) : (
                    expiringSoonRows.slice(0, 8).map((r) => (
                      <TableRow key={`${r.itemId}:${r.closestExpiryDate}`} className={r.daysLeft <= 30 ? 'bg-red-50' : 'bg-amber-50'}>
                        <TableCell>
                          <div className="font-medium text-gray-900">{r.itemName}</div>
                          <div className="text-xs text-gray-500">{r.itemId}</div>
                        </TableCell>
                        <TableCell className="font-medium">{r.closestExpiryDate}</TableCell>
                        <TableCell className="text-right font-semibold">{r.daysLeft}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-red-600" />
            Current Inventory{selectedAmbulance ? ` — ${selectedAmbulance.callSign}` : ''}
          </CardTitle>
          {loadError && <CardDescription className="text-red-600">{loadError}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search items..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-gray-500 py-10">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : inventoryRiskRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-gray-500 py-10">
                      No items found.
                    </TableCell>
                  </TableRow>
                ) : (
                  inventoryRiskRows.map((r) => (
                    <TableRow key={r.itemId} className={r.risk === 'red' ? 'bg-red-50' : r.risk === 'orange' ? 'bg-amber-50' : undefined}>
                      <TableCell>
                        <div className="font-medium text-gray-900">{r.itemName}</div>
                        <div className="text-xs text-gray-500">{r.itemId}</div>
                      </TableCell>
                      <TableCell className="capitalize">{r.category}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {r.quantity} <span className="text-xs text-gray-500 font-normal">{r.unit}</span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AdjustStockDialog
        open={isAdjustOpen}
        onOpenChange={(open) => {
          setIsAdjustOpen(open);
          if (!open) void load();
        }}
        inventoryItems={inventoryItems}
        title="Adjust Ambulance Stock"
        description={selectedAmbulance ? `Add or remove items on ${selectedAmbulance.callSign}.` : 'Add or remove items on this ambulance.'}
        source={{ type: 'ambulance', id: selectedAmbulanceId || '' }}
        allowedItemIds={rows.map((r) => r.itemId)}
      />
    </div>
  );
}

