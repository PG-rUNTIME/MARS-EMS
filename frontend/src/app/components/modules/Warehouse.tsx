import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Package, RefreshCw, ShoppingCart } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { getBatches, getInventoryItems, listTransferRequests, submitTransferRequest, type Batch } from '@/app/services/inventory';
import type { InventoryItem } from '@/app/utils/mockData';

export function Warehouse() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [warehouseBatchesByItem, setWarehouseBatchesByItem] = useState<Record<string, Batch[]>>({});
  const [pendingProcurementItemIds, setPendingProcurementItemIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [stockSearch, setStockSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<'item' | 'category' | 'qty' | 'expiry' | 'reason'>('item');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [isProcureOpen, setIsProcureOpen] = useState(false);
  const [procureItemId, setProcureItemId] = useState<string>('');
  const [procureQty, setProcureQty] = useState<number>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [procureError, setProcureError] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const [inv, pending] = await Promise.all([getInventoryItems(), listTransferRequests('pending')]);
      setItems(inv);
      const pendingProcurement = pending
        .filter((r) => r.sourceType === 'procurement' && r.destinationType === 'warehouse')
        .map((r) => r.itemId);
      setPendingProcurementItemIds(new Set(pendingProcurement));
      // load batches for overview (small dataset; OK to parallelize)
      const batchEntries = await Promise.all(
        inv.map(async (it) => {
          try {
            const bs = await getBatches({ sourceType: 'warehouse', itemId: it.id });
            return [it.id, bs] as const;
          } catch {
            return [it.id, [] as Batch[]] as const;
          }
        })
      );
      setWarehouseBatchesByItem(Object.fromEntries(batchEntries));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load warehouse items');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const today = useMemo(() => new Date(), []);
  const expiringWindowDays = 60;

  const overview = useMemo(() => {
    const itemById = new Map(items.map((i) => [i.id, i]));
    const allBatches = Object.entries(warehouseBatchesByItem).flatMap(([itemId, bs]) =>
      bs.map((b) => ({ ...b, itemId }))
    );

    const parsed = allBatches
      .map((b) => {
        const d = new Date(b.expiryDate + 'T00:00:00');
        return { ...b, expiry: d };
      })
      .filter((b) => Number.isFinite(b.expiry.getTime()));

    const expired = parsed.filter((b) => b.expiryDate !== '2099-12-31' && b.expiry < today);
    const expiringSoon = parsed.filter((b) => {
      if (b.expiryDate === '2099-12-31') return false;
      const diffDays = Math.floor((b.expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= expiringWindowDays;
    });

    // Low stock must come from current warehouse quantities (sum of batch quantities),
    // not from the static `InventoryItem.currentStock` field.
    const whQtyByItem: Record<string, number> = {};
    for (const [itemId, bs] of Object.entries(warehouseBatchesByItem)) {
      whQtyByItem[itemId] = bs.reduce((sum, b) => sum + b.quantity, 0);
    }
    const lowStock = items
      .map((i) => ({ ...i, currentStock: whQtyByItem[i.id] ?? 0 }))
      .filter((i) => i.minStock > 0 && i.currentStock <= i.minStock);

    const totalWarehouseUnits = Object.values(warehouseBatchesByItem).flat().reduce((sum, b) => sum + b.quantity, 0);

    return {
      totalItems: items.length,
      totalWarehouseUnits,
      lowStock,
      expired,
      expiringSoon,
      itemById,
    };
  }, [items, warehouseBatchesByItem, today]);

  const categoryOptions = useMemo(() => {
    const set = new Set(items.map((i) => i.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const procurableItems = useMemo(
    () => items.filter((i) => !pendingProcurementItemIds.has(i.id)),
    [items, pendingProcurementItemIds],
  );

  const warehouseStockRows = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    const rows = items
      .map((i) => {
        const whQty = (warehouseBatchesByItem[i.id] || []).reduce((sum, b) => sum + b.quantity, 0);
        const batches = warehouseBatchesByItem[i.id] || [];
        const dated = batches
          .filter((b) => b.expiryDate !== '2099-12-31')
          .map((b) => ({ ...b, expiry: new Date(b.expiryDate + 'T00:00:00') }))
          .filter((b) => Number.isFinite(b.expiry.getTime()))
          .sort((a, b) => a.expiry.getTime() - b.expiry.getTime());

        const earliestExpiry = dated[0]?.expiry || null;
        const closestExpiryDate = dated[0]?.expiryDate || null;
        const daysToEarliestExpiry = earliestExpiry
          ? Math.floor((earliestExpiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : null;

        const min = i.minStock ?? 0;
        const isVeryLow = whQty <= min;
        const isMediumLow = !isVeryLow && min > 0 && whQty <= Math.ceil(min * 2);
        const expiringWithinMonth = daysToEarliestExpiry !== null && daysToEarliestExpiry >= 0 && daysToEarliestExpiry <= 30;
        const expiringWithinThreeMonths =
          !expiringWithinMonth && daysToEarliestExpiry !== null && daysToEarliestExpiry >= 0 && daysToEarliestExpiry <= 90;

        const highlight: 'red' | 'orange' | null =
          isVeryLow || expiringWithinMonth ? 'red' : isMediumLow || expiringWithinThreeMonths ? 'orange' : null;

        const highlightReasons: string[] = [];
        if (highlight === 'red') {
          if (isVeryLow) highlightReasons.push('Very low stock');
          if (expiringWithinMonth) highlightReasons.push('Expiring within 1 month');
        }
        if (highlight === 'orange') {
          if (isMediumLow) highlightReasons.push('Medium-low stock');
          if (expiringWithinThreeMonths) highlightReasons.push('Expiring within 3 months');
        }

        return {
          ...i,
          warehouseQty: whQty,
          closestExpiryDate,
          highlight,
          highlightReasons,
        };
      })
      .filter((r) => (categoryFilter === 'all' ? true : r.category === categoryFilter))
      .filter((r) => (q ? r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) : true));

    const dir = sortDir === 'asc' ? 1 : -1;
    const dateValue = (d: string | null) => (d ? new Date(d + 'T00:00:00').getTime() : Number.POSITIVE_INFINITY);
    rows.sort((a, b) => {
      switch (sortKey) {
        case 'item': {
          const cmp = a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
          return cmp * dir;
        }
        case 'category': {
          const cmp = (a.category || '').localeCompare(b.category || '') || a.name.localeCompare(b.name);
          return cmp * dir;
        }
        case 'qty': {
          const cmp = (a.warehouseQty - b.warehouseQty) || a.name.localeCompare(b.name);
          return cmp * dir;
        }
        case 'expiry': {
          const cmp = dateValue(a.closestExpiryDate) - dateValue(b.closestExpiryDate) || a.name.localeCompare(b.name);
          return cmp * dir;
        }
        case 'reason': {
          const ar = (a.highlightReasons || []).join(' • ');
          const br = (b.highlightReasons || []).join(' • ');
          const cmp = ar.localeCompare(br) || a.name.localeCompare(b.name);
          return cmp * dir;
        }
        default:
          return 0;
      }
    });
    return rows;
  }, [categoryFilter, items, sortDir, sortKey, stockSearch, warehouseBatchesByItem]);

  const toggleSort = (key: typeof sortKey) => {
    setSortKey((prev) => {
      if (prev === key) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDir('asc');
      return key;
    });
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Warehouse</h1>
          <p className="text-gray-600 mt-1">Central stock (procured inventory) by expiry batches</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsProcureOpen(true)}>
            Procure Stock
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => void load()} disabled={isLoading}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{overview.totalItems}</div>
            <p className="text-xs text-gray-500 mt-1">catalog items</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-600">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Warehouse Units</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{overview.totalWarehouseUnits}</div>
            <p className="text-xs text-gray-500 mt-1">across all batches</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Expiring Soon</CardTitle>
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{overview.expiringSoon.length}</div>
            <p className="text-xs text-gray-500 mt-1">within {expiringWindowDays} days</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Low Stock</CardTitle>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{overview.lowStock.length}</div>
            <p className="text-xs text-gray-500 mt-1">at/below minimum</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Low Stock Items</CardTitle>
            <CardDescription>Items at or below minimum stock</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Current</TableHead>
                    <TableHead className="text-right">Min</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.lowStock.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-6">
                        No low stock items.
                      </TableCell>
                    </TableRow>
                  ) : (
                    overview.lowStock.slice(0, 8).map((i) => (
                      <TableRow key={i.id}>
                        <TableCell>
                          <div className="font-medium text-gray-900">{i.name}</div>
                          <div className="text-xs text-gray-500">{i.id}</div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">{i.currentStock}</TableCell>
                        <TableCell className="text-right">{i.minStock}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expiring Soon</CardTitle>
            <CardDescription>Warehouse batches nearing expiry</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Item</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overview.expiringSoon.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-6">
                        No batches expiring soon.
                      </TableCell>
                    </TableRow>
                  ) : (
                    overview.expiringSoon
                      .slice(0, 8)
                      .map((b) => {
                        const item = overview.itemById.get(b.itemId);
                        return (
                          <TableRow key={b.batchId}>
                            <TableCell>
                              <div className="font-medium text-gray-900">{item?.name || b.itemId}</div>
                              <div className="text-xs text-gray-500">{b.itemId}</div>
                            </TableCell>
                            <TableCell>{b.expiryDate}</TableCell>
                            <TableCell className="text-right font-semibold">{b.quantity}</TableCell>
                          </TableRow>
                        );
                      })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Warehouse Stock</CardTitle>
          <CardDescription>Stock on hand in the warehouse, searchable and filterable by category</CardDescription>
          {error && <CardDescription className="text-red-600">{error}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-3 mb-4">
            <div className="flex-1">
              <Label>Search</Label>
              <Input
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search by item name or ID..."
              />
            </div>
            <div className="w-full md:w-64">
              <Label>Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categoryOptions.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>
                    <button className="underline-offset-4 hover:underline" onClick={() => toggleSort('item')}>
                      Item
                    </button>
                  </TableHead>
                  <TableHead>
                    <button className="underline-offset-4 hover:underline" onClick={() => toggleSort('category')}>
                      Category
                    </button>
                  </TableHead>
                  <TableHead className="text-right">
                    <button className="underline-offset-4 hover:underline" onClick={() => toggleSort('qty')}>
                      Warehouse Qty
                    </button>
                  </TableHead>
                  <TableHead>
                    <button className="underline-offset-4 hover:underline" onClick={() => toggleSort('expiry')}>
                      Closest Expiry
                    </button>
                  </TableHead>
                  <TableHead>
                    <button className="underline-offset-4 hover:underline" onClick={() => toggleSort('reason')}>
                      Reason
                    </button>
                  </TableHead>
                  <TableHead className="text-right">Procure</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-10">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : warehouseStockRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-10">
                      No items match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  warehouseStockRows.map((r) => (
                    <TableRow
                      key={r.id}
                      className={
                        r.highlight === 'red'
                          ? 'bg-red-50'
                          : r.highlight === 'orange'
                            ? 'bg-amber-50'
                            : undefined
                      }
                    >
                      <TableCell>
                        <div className="font-medium text-gray-900">{r.name}</div>
                        <div className="text-xs text-gray-500">{r.id} · {r.unit}</div>
                      </TableCell>
                      <TableCell className="capitalize">{r.category}</TableCell>
                      <TableCell className="text-right font-semibold">{r.warehouseQty}</TableCell>
                      <TableCell className={r.highlight === 'red' ? 'font-semibold text-red-700' : r.highlight === 'orange' ? 'font-semibold text-amber-700' : ''}>
                        {r.closestExpiryDate || '—'}
                      </TableCell>
                      <TableCell className={r.highlight === 'red' ? 'text-red-800 font-medium' : r.highlight === 'orange' ? 'text-amber-800 font-medium' : 'text-gray-500'}>
                        {r.highlightReasons?.length ? r.highlightReasons.join(' • ') : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        {pendingProcurementItemIds.has(r.id) ? (
                          <span className="text-xs text-amber-700 font-medium">Pending approval</span>
                        ) : (
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => {
                              setProcureError(null);
                              setProcureItemId(r.id);
                              setProcureQty(1);
                              setIsProcureOpen(true);
                            }}
                            aria-label={`Procure ${r.name}`}
                            title="Procure stock"
                          >
                            <ShoppingCart className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isProcureOpen} onOpenChange={setIsProcureOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Procure Stock</DialogTitle>
            <DialogDescription>Add newly procured stock into the warehouse.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Item</Label>
              <Select value={procureItemId} onValueChange={setProcureItemId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select item" />
                </SelectTrigger>
                <SelectContent>
                  {procurableItems.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} ({i.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {procurableItems.length === 0 ? (
                <p className="text-xs text-amber-700">All items already have pending procurement requests.</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input type="number" min={1} value={procureQty} onChange={(e) => setProcureQty(Math.max(1, Number(e.target.value)))} />
            </div>

            {procureError && <p className="text-sm text-red-600">{procureError}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsProcureOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                setProcureError(null);
                if (!procureItemId) {
                  setProcureError('Select an item.');
                  return;
                }
                if (pendingProcurementItemIds.has(procureItemId)) {
                  setProcureError('This item already has a pending procurement request.');
                  return;
                }
                setIsSaving(true);
                try {
                  await submitTransferRequest({
                    itemId: procureItemId,
                    // Procurement no longer asks for expiry; store in a long-dated batch.
                    expiryDate: '2099-12-31',
                    quantity: procureQty,
                    sourceType: 'procurement',
                    sourceId: null,
                    destinationType: 'warehouse',
                    destinationId: 'warehouse',
                    notes: 'Procurement',
                  });
                  setIsProcureOpen(false);
                  setProcureItemId('');
                  setProcureQty(1);
                } catch (e) {
                  setProcureError(e instanceof Error ? e.message : 'Failed to submit procurement request');
                } finally {
                  setIsSaving(false);
                  void load();
                }
              }}
              disabled={isSaving || !procureItemId || pendingProcurementItemIds.has(procureItemId)}
            >
              {isSaving ? 'Saving...' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

