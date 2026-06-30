import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Building2, CalendarClock, Package, RefreshCw, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { getBatches, getBaseItems, getBases, getInventoryItems, type BaseItem, type BaseLocation, type Batch } from '@/app/services/inventory';
import { AdjustStockDialog } from '@/app/components/modules/inventory/AdjustStockDialog';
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

export function BaseInventory() {
  const USE_DEV_MOCK = import.meta.env.DEV;
  const [bases, setBases] = useState<BaseLocation[]>([]);
  const [selectedBaseId, setSelectedBaseId] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [batchesByItem, setBatchesByItem] = useState<Record<string, Batch[]>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [isBatchesLoading, setIsBatchesLoading] = useState(false);
  const [batchesError, setBatchesError] = useState<string | null>(null);

  const selectedBase = useMemo(
    () => bases.find((b) => b.id === selectedBaseId) || null,
    [bases, selectedBaseId]
  );

  async function load() {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [b, itemsTemplate] = await Promise.all([getBases(), getInventoryItems()]);
      setBases(b);
      setInventoryItems(itemsTemplate);
      const nextSelected = selectedBaseId || b[0]?.id || null;
      setSelectedBaseId(nextSelected);

      if (!nextSelected) {
        setRows([]);
        return;
      }

      const baseItems: BaseItem[] = await getBaseItems(nextSelected);
      const itemById = new Map(itemsTemplate.map((i) => [i.id, i]));

      const merged: Row[] = baseItems
        .map((bi) => {
          const item = itemById.get(bi.itemId);
          if (!item) return null;
          return {
            itemId: bi.itemId,
            itemName: item.name,
            category: item.category,
            unit: item.unit,
            quantity: bi.quantity,
            lastUpdated: bi.lastUpdated,
          };
        })
        .filter((x): x is Row => Boolean(x))
        .sort((a, b2) => a.itemName.localeCompare(b2.itemName));

      setRows(merged);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load base inventory');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedBaseId) return;
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [baseItems, itemsTemplate] = await Promise.all([getBaseItems(selectedBaseId), getInventoryItems()]);
        setInventoryItems(itemsTemplate);
        const itemById = new Map(itemsTemplate.map((i) => [i.id, i]));
        const merged: Row[] = baseItems
          .map((bi) => {
            const item = itemById.get(bi.itemId);
            if (!item) return null;
            return {
              itemId: bi.itemId,
              itemName: item.name,
              category: item.category,
              unit: item.unit,
              quantity: bi.quantity,
              lastUpdated: bi.lastUpdated,
            };
          })
          .filter((x): x is Row => Boolean(x))
          .sort((a, b2) => a.itemName.localeCompare(b2.itemName));
        setRows(merged);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Failed to load base inventory');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [selectedBaseId]);

  useEffect(() => {
    if (!selectedBaseId) return;
    if (!rows.length) {
      setBatchesByItem({});
      return;
    }
    (async () => {
      setIsBatchesLoading(true);
      setBatchesError(null);
      try {
        const results = await Promise.all(
          rows.map(async (r) => {
            const bs = await getBatches({ sourceType: 'base', sourceId: selectedBaseId, itemId: r.itemId });
            return [r.itemId, bs] as const;
          })
        );
        setBatchesByItem(Object.fromEntries(results));
      } catch (e) {
        setBatchesError(e instanceof Error ? e.message : 'Failed to load expiry batches');
        setBatchesByItem({});
      } finally {
        setIsBatchesLoading(false);
      }
    })();
  }, [rows, selectedBaseId]);

  const mockRows = useMemo<Row[]>(() => {
    if (!USE_DEV_MOCK || rows.length > 0) return [];
    const sample = inventoryItems.slice(0, 10);
    return sample.map((i, idx) => {
      const min = Math.max(1, i.minStock || 1);
      const qty = idx % 3 === 0 ? Math.max(0, min - 1) : idx % 3 === 1 ? Math.ceil(min * 1.4) : Math.ceil(min * 2.2);
      return { itemId: i.id, itemName: i.name, category: i.category, unit: i.unit, quantity: qty };
    });
  }, [USE_DEV_MOCK, rows.length, inventoryItems]);
  const mockBatchesByItem = useMemo<Record<string, Batch[]>>(
    () =>
      Object.fromEntries(
        mockRows.map((r, idx) => [
          r.itemId,
          [
            { batchId: `mock-b-${r.itemId}-1`, itemId: r.itemId, expiryDate: idx % 2 === 0 ? '2026-05-10' : '2026-05-26', quantity: Math.max(1, Math.floor(r.quantity / 2)) },
            { batchId: `mock-b-${r.itemId}-2`, itemId: r.itemId, expiryDate: '2026-06-18', quantity: Math.max(1, r.quantity - Math.max(1, Math.floor(r.quantity / 2))) },
          ],
        ]),
      ),
    [mockRows],
  );
  const sourceRows = USE_DEV_MOCK && rows.length === 0 ? mockRows : rows;
  const sourceBatches = USE_DEV_MOCK && rows.length === 0 ? mockBatchesByItem : batchesByItem;
  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return sourceRows;
    return sourceRows.filter((r) => r.itemName.toLowerCase().includes(q) || r.itemId.toLowerCase().includes(q));
  }, [sourceRows, searchTerm]);

  const totalUnits = useMemo(() => filtered.reduce((sum, r) => sum + r.quantity, 0), [filtered]);

  const itemById = useMemo(() => new Map(inventoryItems.map((i) => [i.id, i])), [inventoryItems]);

  const lowStockRows = useMemo(() => {
    return filtered
      .map((r) => {
        const tmpl = itemById.get(r.itemId);
        const min = tmpl?.minStock ?? 0;
        const bs = (sourceBatches[r.itemId] || []).filter((b) => b.expiryDate !== '2099-12-31');
        const days = bs
          .map((b) => Math.floor((new Date(`${b.expiryDate}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
          .filter((d) => Number.isFinite(d) && d >= 0);
        const daysLeft = days.length ? Math.min(...days) : null;
        const veryLow = min > 0 && r.quantity <= min;
        const moderateLow = !veryLow && min > 0 && r.quantity <= Math.ceil(min * 2);
        const exp30 = daysLeft !== null && daysLeft <= 30;
        const exp60 = !exp30 && daysLeft !== null && daysLeft <= 60;
        const risk: RiskLevel = veryLow || exp30 ? 'red' : moderateLow || exp60 ? 'orange' : null;
        return { ...r, minStock: min, risk };
      })
      .filter((r) => r.minStock > 0 && r.quantity <= r.minStock)
      .sort((a, b) => (a.quantity - a.minStock) - (b.quantity - b.minStock));
  }, [filtered, itemById, sourceBatches]);

  const expiringSoonRows = useMemo(() => {
    const today = new Date();
    const EXPIRING_SOON_DAYS = 60;
    const toTime = (d: string) => new Date(d + 'T00:00:00').getTime();
    return filtered
      .map((r) => {
        const bs = (sourceBatches[r.itemId] || [])
          .filter((b) => b.expiryDate && b.expiryDate !== '2099-12-31')
          .map((b) => ({ ...b, expiryTime: toTime(b.expiryDate) }))
          .filter((b) => Number.isFinite(b.expiryTime))
          .sort((a, b) => a.expiryTime - b.expiryTime);
        const closest = bs[0]?.expiryDate || null;
        const daysLeft = closest ? Math.floor((toTime(closest) - today.getTime()) / (1000 * 60 * 60 * 24)) : null;
        return { ...r, closestExpiryDate: closest, daysLeft };
      })
      .filter((r) => r.closestExpiryDate && r.daysLeft !== null && r.daysLeft >= 0 && r.daysLeft <= EXPIRING_SOON_DAYS)
      .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0));
  }, [sourceBatches, filtered]);

  const riskByItemId = useMemo(() => {
    const map = new Map<string, RiskLevel>();
    for (const r of filtered) {
      const min = itemById.get(r.itemId)?.minStock ?? 0;
      const bs = (sourceBatches[r.itemId] || []).filter((b) => b.expiryDate !== '2099-12-31');
      const days = bs
        .map((b) => Math.floor((new Date(`${b.expiryDate}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
        .filter((d) => Number.isFinite(d) && d >= 0);
      const d = days.length ? Math.min(...days) : null;
      const veryLow = min > 0 && r.quantity <= min;
      const moderateLow = !veryLow && min > 0 && r.quantity <= Math.ceil(min * 2);
      const exp30 = d !== null && d <= 30;
      const exp60 = !exp30 && d !== null && d <= 60;
      map.set(r.itemId, veryLow || exp30 ? 'red' : moderateLow || exp60 ? 'orange' : null);
    }
    return map;
  }, [filtered, itemById, sourceBatches]);

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Base Inventory</h1>
          <p className="text-gray-600 mt-1">View stock held at each base</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setIsAdjustOpen(true)} disabled={!selectedBaseId}>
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
          <CardTitle className="text-sm">Select Base</CardTitle>
          <CardDescription>Choose a base to view its current stock</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {bases.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBaseId(b.id)}
                className={`p-4 border-2 rounded-lg text-left transition-all ${
                  selectedBaseId === b.id ? 'border-red-600 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="h-5 w-5 text-red-600" />
                  <span className="font-bold">{b.name}</span>
                </div>
                <div className="text-xs text-gray-600">
                  <div>{b.city}</div>
                  <div className="mt-1">{b.code}</div>
                </div>
              </button>
            ))}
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
        title="Adjust Base Stock"
        description={selectedBase ? `Add or remove items at ${selectedBase.name}.` : 'Add or remove items at this base.'}
        source={{ type: 'base', id: selectedBaseId || '' }}
        allowedItemIds={rows.map((r) => r.itemId)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Items</CardTitle>
              <Package className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{filtered.length}</div>
            <p className="text-xs text-gray-500 mt-1">{selectedBase ? `at ${selectedBase.name}` : 'No base selected'}</p>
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
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Low Stock
            </CardTitle>
            <CardDescription>
              Items at or below minimum stock
              {isBatchesLoading ? null : null}
            </CardDescription>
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
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">Loading...</TableCell>
                    </TableRow>
                  ) : lowStockRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">No low stock items.</TableCell>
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
                        <TableCell className="text-right">{(r as unknown as { minStock: number }).minStock}</TableCell>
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
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-red-600" />
              Expiring Soon
            </CardTitle>
            <CardDescription>Closest-expiry batches within 60 days</CardDescription>
            {batchesError ? <CardDescription className="text-red-600">{batchesError}</CardDescription> : null}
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
                  {isBatchesLoading ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">Loading...</TableCell>
                    </TableRow>
                  ) : expiringSoonRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">No items expiring soon.</TableCell>
                    </TableRow>
                  ) : (
                    expiringSoonRows.slice(0, 8).map((r) => (
                      <TableRow key={r.itemId} className={(r as { daysLeft: number }).daysLeft <= 30 ? 'bg-red-50' : 'bg-amber-50'}>
                        <TableCell>
                          <div className="font-medium text-gray-900">{r.itemName}</div>
                          <div className="text-xs text-gray-500">{r.itemId}</div>
                        </TableCell>
                        <TableCell className="font-medium">{(r as unknown as { closestExpiryDate: string }).closestExpiryDate}</TableCell>
                        <TableCell className="text-right font-semibold">{(r as unknown as { daysLeft: number }).daysLeft}</TableCell>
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
            Current Inventory{selectedBase ? ` — ${selectedBase.name}` : ''}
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
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-gray-500 py-10">
                      No items found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((r) => (
                    <TableRow key={r.itemId} className={riskByItemId.get(r.itemId) === 'red' ? 'bg-red-50' : riskByItemId.get(r.itemId) === 'orange' ? 'bg-amber-50' : undefined}>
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
    </div>
  );
}

