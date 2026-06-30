import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import type { InventoryItem } from '@/app/utils/mockData';
import { getAmbulances, getBases, getBatches, getJumpBags, submitTransferRequest, type AmbulanceLite, type BaseLocation, type Batch, type JumpBag } from '@/app/services/inventory';

export function AdjustStockDialog({
  open,
  onOpenChange,
  inventoryItems,
  title,
  description,
  source,
  allowedItemIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inventoryItems: InventoryItem[];
  title: string;
  description: string;
  source: { type: 'base' | 'ambulance' | 'jump_bag'; id: string };
  allowedItemIds?: string[];
}) {
  const [action, setAction] = useState<'add' | 'remove'>('add');
  const [fromType, setFromType] = useState<'warehouse' | 'base' | 'ambulance' | 'jump_bag'>('warehouse');
  const [fromId, setFromId] = useState<string>('');
  const [itemId, setItemId] = useState<string>('');
  const [batchId, setBatchId] = useState<string>('');
  const [batches, setBatches] = useState<Batch[]>([]);
  const [destinationType, setDestinationType] = useState<'base' | 'ambulance' | 'jump_bag'>('base');
  const [destinationId, setDestinationId] = useState<string>('');
  const [bases, setBases] = useState<BaseLocation[]>([]);
  const [ambulances, setAmbulances] = useState<AmbulanceLite[]>([]);
  const [jumpBags, setJumpBags] = useState<JumpBag[]>([]);
  const [qty, setQty] = useState<number>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed = useMemo(() => {
    // Only restrict the item list when removing from the current holder.
    if (action !== 'remove') return inventoryItems;
    if (!allowedItemIds || allowedItemIds.length === 0) return inventoryItems;
    const set = new Set(allowedItemIds);
    return inventoryItems.filter((i) => set.has(i.id));
  }, [action, allowedItemIds, inventoryItems]);

  const selected = useMemo(() => allowed.find((i) => i.id === itemId) || null, [allowed, itemId]);
  const selectedBatch = useMemo(() => batches.find((b) => b.batchId === batchId) || null, [batches, batchId]);

  const effectiveSource = useMemo(() => {
    if (action === 'remove') return { type: source.type, id: source.id };
    return { type: fromType, id: fromType === 'warehouse' ? null : fromId };
  }, [action, fromId, fromType, source.id, source.type]);

  const effectiveDestination = useMemo(() => {
    if (action === 'add') return { type: source.type, id: source.id };
    return { type: destinationType, id: destinationId };
  }, [action, destinationId, destinationType, source.id, source.type]);

  async function handleConfirm() {
    setError(null);
    if (action === 'add' && fromType !== 'warehouse' && !fromId) {
      setError('Select a source (from).');
      return;
    }
    if (!itemId) {
      setError('Select an item.');
      return;
    }
    if (!batchId) {
      setError('Select an expiry batch.');
      return;
    }
    if (action === 'remove' && !destinationId) {
      setError('Select a destination.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1) {
      setError('Quantity must be at least 1.');
      return;
    }
    setIsSaving(true);
    try {
      await submitTransferRequest({
        itemId,
        expiryDate: selectedBatch?.expiryDate || '',
        quantity: qty,
        sourceType: effectiveSource.type,
        sourceId: effectiveSource.id,
        destinationType: effectiveDestination.type,
        destinationId: effectiveDestination.id,
        notes: null,
      });
      onOpenChange(false);
      setAction('add');
      setFromType('warehouse');
      setFromId('');
      setItemId('');
      setQty(1);
      setBatchId('');
      setDestinationType('base');
      setDestinationId('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to adjust stock');
    } finally {
      setIsSaving(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    setError(null);
    (async () => {
      try {
        const [b, a, j] = await Promise.all([getBases(), getAmbulances(), getJumpBags()]);
        setBases(b);
        setAmbulances(a);
        setJumpBags(j);
      } catch {
        // ignore; errors will surface on transfer
      }
    })();
  }, [open]);

  useEffect(() => {
    if (!open || !itemId) {
      setBatches([]);
      setBatchId('');
      return;
    }
    (async () => {
      try {
        const bs = await getBatches({
          sourceType: effectiveSource.type,
          sourceId: effectiveSource.id || undefined,
          itemId,
        });
        setBatches(bs);
        setBatchId(bs[0]?.batchId || '');
      } catch (e) {
        setBatches([]);
        setBatchId('');
        setError(e instanceof Error ? e.message : 'Failed to load batches');
      }
    })();
  }, [effectiveSource.id, effectiveSource.type, itemId, open]);

  useEffect(() => {
    if (!open) return;
    if (!allowed.find((i) => i.id === itemId)) {
      setItemId('');
      setBatches([]);
      setBatchId('');
    }
  }, [allowed, itemId, open]);

  useEffect(() => {
    // reset destination selection when switching type
    setDestinationId('');
  }, [destinationType]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Action</Label>
            <Select
              value={action}
              onValueChange={(v) => {
                setAction(v as 'add' | 'remove');
                setItemId('');
                setBatchId('');
                setBatches([]);
                setFromType('warehouse');
                setFromId('');
                setDestinationType('base');
                setDestinationId('');
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">Add stock (move into this)</SelectItem>
                <SelectItem value="remove">Remove stock (move out of this)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {action === 'add' && (
            <>
              <div className="space-y-2">
                <Label>Move from</Label>
                <Select value={fromType} onValueChange={(v) => setFromType(v as any)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="warehouse">Warehouse</SelectItem>
                    <SelectItem value="base">Base</SelectItem>
                    <SelectItem value="ambulance">Ambulance</SelectItem>
                    <SelectItem value="jump_bag">Jump bag</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {fromType !== 'warehouse' && (
                <div className="space-y-2">
                  <Label>Source</Label>
                  <Select value={fromId} onValueChange={setFromId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                      {fromType === 'base' &&
                        bases.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name} ({b.code})
                          </SelectItem>
                        ))}
                      {fromType === 'ambulance' &&
                        ambulances.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.callSign} — {a.base}
                          </SelectItem>
                        ))}
                      {fromType === 'jump_bag' &&
                        jumpBags.map((j) => (
                          <SelectItem key={j.id} value={j.id}>
                            {j.name} — {j.base}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </>
          )}

          <div className="space-y-2">
            <Label>Item</Label>
            <Select value={itemId} onValueChange={setItemId}>
              <SelectTrigger>
                <SelectValue placeholder="Select item" />
              </SelectTrigger>
              <SelectContent>
                {allowed.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.name} ({i.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected && <p className="text-xs text-gray-500">Unit: {selected.unit} · Category: {selected.category}</p>}
          </div>

          <div className="space-y-2">
            <Label>Expiry batch</Label>
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger>
                <SelectValue placeholder={itemId ? 'Select expiry date' : 'Select an item first'} />
              </SelectTrigger>
              <SelectContent>
                {batches.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-gray-500">No batches available for this item on the source.</div>
                ) : batches.map((b) => (
                  <SelectItem key={b.batchId} value={b.batchId}>
                    {b.expiryDate} — {b.quantity} available
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {action === 'remove' && (
            <>
              <div className="space-y-2">
                <Label>Move to</Label>
                <Select value={destinationType} onValueChange={(v) => setDestinationType(v as any)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select destination type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="base">Base</SelectItem>
                    <SelectItem value="ambulance">Ambulance</SelectItem>
                    <SelectItem value="jump_bag">Jump bag</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Destination</Label>
                <Select value={destinationId} onValueChange={setDestinationId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {destinationType === 'base' &&
                      bases.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name} ({b.code})
                        </SelectItem>
                      ))}
                    {destinationType === 'ambulance' &&
                      ambulances.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.callSign} — {a.base}
                        </SelectItem>
                      ))}
                    {destinationType === 'jump_bag' &&
                      jumpBags.map((j) => (
                        <SelectItem key={j.id} value={j.id}>
                          {j.name} — {j.base}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label>Quantity</Label>
            <Input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
            />
            {selectedBatch && (
              <p className="text-xs text-gray-500">
                Available in selected batch: {selectedBatch.quantity}
              </p>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={() => void handleConfirm()} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Confirm'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

