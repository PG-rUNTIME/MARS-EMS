import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '@/app/contexts/RoleContext';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  Package,
  RefreshCw,
  Truck,
  BriefcaseMedical,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import type { InventoryItem } from '@/app/utils/mockData';
import {
  getAmbulances,
  getAmbulanceItems,
  getBatches,
  getBaseItems,
  getBases,
  getInventoryItems,
  getJumpBagItems,
  getJumpBags,
  listTransferRequests,
  type TransferRequestOut,
  type AmbulanceLite,
  type BaseItem,
  type BaseLocation,
  type Batch,
  type HolderItem,
  type JumpBag,
  type JumpBagItem,
} from '@/app/services/inventory';

type LowStockRow = {
  itemId: string;
  itemName: string;
  sourceKind: 'warehouse' | 'ambulance' | 'base' | 'jump_bag';
  sourceLabel: string;
  qty: number;
  minStock: number;
  unit: string;
};

type ExpiringRow = {
  itemId: string;
  itemName: string;
  sourceKind: 'warehouse' | 'ambulance' | 'base' | 'jump_bag';
  sourceLabel: string;
  closestExpiryDate: string;
  daysLeft: number;
  expiringQty: number;
};

const EXPIRING_WINDOW_DAYS = 60;

function parseExpiryDate(expiryDate: string): Date | null {
  if (!expiryDate || expiryDate === '2099-12-31') return null;
  const d = new Date(expiryDate + 'T00:00:00');
  if (!Number.isFinite(d.getTime())) return null;
  return d;
}

export function InventoryHubDashboard() {
  const navigate = useNavigate();
  const { currentUser, hasAccess } = useRole();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [lowStockRows, setLowStockRows] = useState<LowStockRow[]>([]);
  const [expiringRows, setExpiringRows] = useState<ExpiringRow[]>([]);
  const [recentMyMoves, setRecentMyMoves] = useState<TransferRequestOut[]>([]);
  const [lowStockDistinctCount, setLowStockDistinctCount] = useState(0);
  const [expiringDistinctCount, setExpiringDistinctCount] = useState(0);

  const kpis = useMemo(() => {
    return {
      totalItems: items.length,
      lowStockItems: lowStockDistinctCount,
      expiringItems: expiringDistinctCount,
    };
  }, [items.length, lowStockDistinctCount, expiringDistinctCount]);

  async function safeGetBatches(params: Parameters<typeof getBatches>[0]): Promise<Batch[]> {
    try {
      return await getBatches(params);
    } catch {
      return [];
    }
  }

  async function load() {
    setIsLoading(true);
    setError(null);

    try {
      const [inventoryItems, ambulances, bases, jumpBags] = await Promise.all([
        getInventoryItems(),
        getAmbulances(),
        getBases(),
        getJumpBags(),
      ]);

      setItems(inventoryItems);
      const itemById = new Map(inventoryItems.map((i) => [i.id, i]));

      const now = new Date();
      const todayMs = now.getTime();
      const lowStockAcc: LowStockRow[] = [];
      const expiringAcc: ExpiringRow[] = [];

      const warehouseLowRows = inventoryItems
        .filter((i) => i.minStock > 0 && i.currentStock <= i.minStock)
        .map((i) => ({
          itemId: i.id,
          itemName: i.name,
          sourceKind: 'warehouse' as const,
          sourceLabel: 'Warehouse',
          qty: i.currentStock,
          minStock: i.minStock,
          unit: i.unit,
        }));
      lowStockAcc.push(...warehouseLowRows);

      // Holder items (quantities) — needed for low stock and for selecting which item batches to fetch.
      const holderResults = await Promise.all(
        [
          ...ambulances.map(async (a: AmbulanceLite) => ({
            sourceKind: 'ambulance' as const,
            sourceId: a.id,
            sourceLabel: a.callSign,
            items: (await getAmbulanceItems(a.id)) as HolderItem[],
          })),
          ...bases.map(async (b: BaseLocation) => ({
            sourceKind: 'base' as const,
            sourceId: b.id,
            sourceLabel: b.name,
            items: (await getBaseItems(b.id)) as BaseItem[],
          })),
          ...jumpBags.map(async (jb: JumpBag) => ({
            sourceKind: 'jump_bag' as const,
            sourceId: jb.id,
            sourceLabel: jb.name,
            items: (await getJumpBagItems(jb.id)) as JumpBagItem[],
          })),
        ] as Array<Promise<{
          sourceKind: 'ambulance' | 'base' | 'jump_bag';
          sourceId: string;
          sourceLabel: string;
          items: HolderItem[];
        }>>
      );

      // Expiring soon batches: for each source-item pair with quantity > 0.
      // NOTE: We fetch batches only for items actually present in each holder to keep requests reasonable.
      await Promise.all(
        holderResults.map(async (holder) => {
          const presentItems = holder.items.filter((hi) => hi.quantity > 0);
          // Low stock rows for holders
          for (const hi of presentItems) {
            const tmpl = itemById.get(hi.itemId);
            if (!tmpl) continue;
            if (tmpl.minStock > 0 && hi.quantity <= tmpl.minStock) {
              lowStockAcc.push({
                itemId: hi.itemId,
                itemName: tmpl.name,
                sourceKind: holder.sourceKind,
                sourceLabel: holder.sourceLabel,
                qty: hi.quantity,
                minStock: tmpl.minStock,
                unit: tmpl.unit,
              });
            }
          }

          const uniqueItemIds = Array.from(new Set(presentItems.map((p) => p.itemId)));
          await Promise.all(
            uniqueItemIds.map(async (itemId) => {
              const bs = await safeGetBatches({
                sourceType: holder.sourceKind,
                sourceId: holder.sourceId,
                itemId,
              });

              if (!bs.length) return;

              const expiringBatches = bs
                .map((b) => {
                  const d = parseExpiryDate(b.expiryDate);
                  if (!d) return null;
                  const daysLeft = Math.floor((d.getTime() - todayMs) / (1000 * 60 * 60 * 24));
                  return { b, d, daysLeft };
                })
                .filter((x): x is { b: Batch; d: Date; daysLeft: number } => Boolean(x) && x.daysLeft >= 0 && x.daysLeft <= EXPIRING_WINDOW_DAYS)
                .sort((a, b) => a.d.getTime() - b.d.getTime());

              if (!expiringBatches.length) return;

              const closest = expiringBatches[0];
              const expiringQty = expiringBatches.reduce((sum, x) => sum + x.b.quantity, 0);
              const tmpl = itemById.get(itemId);
              if (!tmpl) return;

              expiringAcc.push({
                itemId,
                itemName: tmpl.name,
                sourceKind: holder.sourceKind,
                sourceLabel: holder.sourceLabel,
                closestExpiryDate: closest.b.expiryDate,
                daysLeft: closest.daysLeft,
                expiringQty,
              });
            })
          );
        })
      );

      // Warehouse expiring soon
      const warehouseItemIds = inventoryItems.filter((i) => i.currentStock > 0).map((i) => i.id);
      await Promise.all(
        warehouseItemIds.map(async (itemId) => {
          const tmpl = itemById.get(itemId);
          if (!tmpl) return;
          const bs = await safeGetBatches({ sourceType: 'warehouse', itemId });
          if (!bs.length) return;

          const expiringBatches = bs
            .map((b) => {
              const d = parseExpiryDate(b.expiryDate);
              if (!d) return null;
              const daysLeft = Math.floor((d.getTime() - todayMs) / (1000 * 60 * 60 * 24));
              return { b, d, daysLeft };
            })
            .filter((x): x is { b: Batch; d: Date; daysLeft: number } => Boolean(x) && x.daysLeft >= 0 && x.daysLeft <= EXPIRING_WINDOW_DAYS)
            .sort((a, b) => a.d.getTime() - b.d.getTime());

          if (!expiringBatches.length) return;

          const closest = expiringBatches[0];
          const expiringQty = expiringBatches.reduce((sum, x) => sum + x.b.quantity, 0);
          expiringAcc.push({
            itemId,
            itemName: tmpl.name,
            sourceKind: 'warehouse',
            sourceLabel: 'Warehouse',
            closestExpiryDate: closest.b.expiryDate,
            daysLeft: closest.daysLeft,
            expiringQty,
          });
        })
      );

      // De-dupe expiring rows by itemId+sourceKind+sourceLabel (in case duplicates occur from API quirks).
      const expiringKey = (r: ExpiringRow) => `${r.sourceKind}:${r.sourceLabel}:${r.itemId}`;
      const expiringMap = new Map<string, ExpiringRow>();
      for (const r of expiringAcc) expiringMap.set(expiringKey(r), r);

      const lowStockKey = (r: LowStockRow) => `${r.sourceKind}:${r.sourceLabel}:${r.itemId}`;
      const lowStockMap = new Map<string, LowStockRow>();
      for (const r of lowStockAcc) lowStockMap.set(lowStockKey(r), r);

      const lowSorted = Array.from(lowStockMap.values()).sort((a, b) => a.qty - b.qty);
      const expiringSorted = Array.from(expiringMap.values()).sort(
        (a, b) => new Date(a.closestExpiryDate + 'T00:00:00').getTime() - new Date(b.closestExpiryDate + 'T00:00:00').getTime()
      );

      setLowStockRows(lowSorted.slice(0, 10));
      setExpiringRows(expiringSorted.slice(0, 10));
      setLowStockDistinctCount(new Set(Array.from(lowStockMap.values()).map((r) => r.itemId)).size);
      setExpiringDistinctCount(new Set(Array.from(expiringMap.values()).map((r) => r.itemId)).size);
      const allReq = await listTransferRequests('all');
      const mine = allReq
        .filter((r) => r.status !== 'pending')
        .filter((r) => r.requestedBy && currentUser?.name && r.requestedBy === currentUser.name)
        .slice(0, 5);
      setRecentMyMoves(mine);
      setLastUpdated(new Date().toISOString());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load inventory dashboard');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sourceIcon = (kind: LowStockRow['sourceKind'] | ExpiringRow['sourceKind']) => {
    switch (kind) {
      case 'warehouse':
        return <Package className="h-4 w-4 text-blue-600" />;
      case 'ambulance':
        return <Truck className="h-4 w-4 text-red-600" />;
      case 'base':
        return <Building2 className="h-4 w-4 text-amber-600" />;
      case 'jump_bag':
        return <BriefcaseMedical className="h-4 w-4 text-green-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Dashboard</h1>
          <p className="text-gray-600 mt-1">Warehouse + Ambulance + Base + Jump Bag stock health</p>
          {lastUpdated ? (
            <p className="text-xs text-gray-500 mt-2">Last updated: {new Date(lastUpdated).toLocaleString()}</p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => void load()} disabled={isLoading}>
            <RefreshCw className="h-4 w-4" />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {error ? (
        <Card>
          <CardContent className="pt-6 text-sm text-red-600">{error}</CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Catalog Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{kpis.totalItems}</div>
            <p className="text-xs text-gray-500 mt-1">tracked inventory items</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-600">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Low Stock Alerts</CardTitle>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{kpis.lowStockItems}</div>
            <p className="text-xs text-gray-500 mt-1">items at/below minimum</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Expiring Soon</CardTitle>
              <CalendarClock className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{kpis.expiringItems}</div>
            <p className="text-xs text-gray-500 mt-1">items with batches in {EXPIRING_WINDOW_DAYS} days</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Your Workspace</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary">{currentUser?.role === 'inventory_supervisor' ? 'Supervisor' : 'Officer'}</Badge>
            </div>
            <p className="text-xs text-gray-500 mt-2">Quick actions below</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Recent Inventory Moves</CardTitle>
          <CardDescription>Latest 5 requests you raised (excluding pending)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-8">Loading...</TableCell>
                  </TableRow>
                ) : recentMyMoves.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-8">No completed/rejected moves yet.</TableCell>
                  </TableRow>
                ) : (
                  recentMyMoves.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="font-medium text-gray-900">{r.itemId}</div>
                        <div className="text-xs text-gray-500">{r.expiryDate}</div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">{r.quantity}</TableCell>
                      <TableCell className="capitalize">{r.sourceType}{r.sourceId ? ` (${r.sourceId})` : ''}</TableCell>
                      <TableCell className="capitalize">{r.destinationType} ({r.destinationId})</TableCell>
                      <TableCell>
                        <Badge className={r.status === 'approved' ? 'bg-green-100 text-green-800 hover:bg-green-100' : 'bg-red-100 text-red-800 hover:bg-red-100'}>
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(r.requestedAt).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Quick Access</CardTitle>
            <CardDescription>Jump to inventory sections</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/warehouse')}>
              <Package className="h-4 w-4" />
              Warehouse
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/ambulance-inventory')}>
              <Truck className="h-4 w-4" />
              Ambulance Inventory
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/base-inventory')}>
              <Building2 className="h-4 w-4" />
              Base Inventory
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/jump-bag-inventory')}>
              <BriefcaseMedical className="h-4 w-4" />
              Jump Bag Inventory
            </Button>
            {hasAccess('inventory-approvals') ? (
              <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/inventory-approvals')}>
                <AlertTriangle className="h-4 w-4" />
                Inventory Approvals
              </Button>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 border-l-4 border-l-red-600">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Low Stock Items
            </CardTitle>
            <CardDescription>At/below minimum stock</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Item</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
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
                    lowStockRows.map((r) => (
                      <TableRow key={`${r.sourceKind}:${r.sourceLabel}:${r.itemId}`}>
                        <TableCell>
                          <div className="font-medium text-gray-900">{r.itemName}</div>
                          <div className="text-xs text-gray-500">{r.itemId}</div>
                          <div className="text-xs text-gray-500 mt-1">Min: {r.minStock}</div>
                        </TableCell>
                        <TableCell className="capitalize">
                          <div className="flex items-center gap-2">
                            {sourceIcon(r.sourceKind)}
                            <div>
                              <div className="font-medium">{r.sourceLabel}</div>
                              <div className="text-xs text-gray-500">{r.sourceKind.replace('_', ' ')}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {r.qty} <span className="text-xs text-gray-500 font-normal">{r.unit}</span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 border-l-4 border-l-amber-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-amber-500" />
              Expiring Soon
            </CardTitle>
            <CardDescription>Closest-expiry batches within {EXPIRING_WINDOW_DAYS} days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Item</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead className="text-right">Expiry</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        Loading...
                      </TableCell>
                    </TableRow>
                  ) : expiringRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-8">
                        No batches expiring soon.
                      </TableCell>
                    </TableRow>
                  ) : (
                    expiringRows.map((r) => (
                      <TableRow key={`${r.sourceKind}:${r.sourceLabel}:${r.itemId}:${r.closestExpiryDate}`}>
                        <TableCell>
                          <div className="font-medium text-gray-900">{r.itemName}</div>
                          <div className="text-xs text-gray-500">{r.itemId}</div>
                          <div className="text-xs text-gray-500 mt-1">Qty in window: {r.expiringQty}</div>
                        </TableCell>
                        <TableCell className="capitalize">
                          <div className="flex items-center gap-2">
                            {sourceIcon(r.sourceKind)}
                            <div>
                              <div className="font-medium">{r.sourceLabel}</div>
                              <div className="text-xs text-gray-500">{r.sourceKind.replace('_', ' ')}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {r.closestExpiryDate}
                          <div className="text-xs text-amber-700 font-medium">{r.daysLeft} day(s)</div>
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
    </div>
  );
}

