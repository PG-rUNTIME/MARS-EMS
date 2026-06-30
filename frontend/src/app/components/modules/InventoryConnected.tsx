import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Plus, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/app/components/ui/dialog';
import type { InventoryItem } from '@/app/utils/mockData';
import { createInventoryItem, getInventoryItems, restockItem } from '@/app/services/inventory';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: 'medical',
  currentStock: '0',
  minStock: '0',
  maxStock: '0',
  unit: 'pcs',
  expiryDate: '',
  location: '',
  supplier: '',
  cost: '0',
};

export function InventoryConnected() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [restockQty, setRestockQty] = useState<Record<string, string>>({});

  async function loadItems() {
    setLoading(true);
    setError(null);
    try {
      const data = await getInventoryItems();
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItems();
  }, []);

  const lowStock = useMemo(
    () => items.filter((i) => i.currentStock <= i.minStock).length,
    [items]
  );

  async function handleCreate() {
    try {
      await createInventoryItem({
        name: form.name,
        sku: form.sku,
        category: form.category as InventoryItem['category'],
        currentStock: Number(form.currentStock),
        minStock: Number(form.minStock),
        maxStock: Number(form.maxStock),
        unit: form.unit,
        expiryDate: form.expiryDate || undefined,
        location: form.location,
        supplier: form.supplier,
        cost: Number(form.cost),
      });
      setForm(EMPTY_FORM);
      await loadItems();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create item');
    }
  }

  async function handleRestock(itemId: string) {
    const quantity = Number(restockQty[itemId] || '0');
    if (quantity <= 0) return;
    try {
      await restockItem(itemId, quantity);
      setRestockQty((prev) => ({ ...prev, [itemId]: '' }));
      await loadItems();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to restock item');
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Inventory (Database Linked)</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void loadItems()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Inventory Item</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(form).map(([key, value]) => (
                  <div key={key} className="space-y-1">
                    <Label className="capitalize">{key}</Label>
                    <Input
                      value={value}
                      onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
              <DialogFooter>
                <Button onClick={() => void handleCreate()}>Save</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Total Items</CardTitle></CardHeader>
          <CardContent>{items.length}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Low Stock Alerts</CardTitle></CardHeader>
          <CardContent className="text-red-600 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {lowStock}
          </CardContent>
        </Card>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="text-sm text-gray-500">Loading inventory...</p> : null}

      <Card>
        <CardHeader><CardTitle>Items</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Min</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Restock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.sku}</TableCell>
                  <TableCell>{item.currentStock}</TableCell>
                  <TableCell>{item.minStock}</TableCell>
                  <TableCell>{item.location}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Input
                        className="w-24"
                        value={restockQty[item.id] ?? ''}
                        onChange={(e) =>
                          setRestockQty((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Qty"
                      />
                      <Button size="sm" onClick={() => void handleRestock(item.id)}>
                        Restock
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

