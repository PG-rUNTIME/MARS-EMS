import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BriefcaseMedical,
  Building2,
  Calendar,
  DollarSign,
  Download,
  FileText,
  Printer,
  Package,
  Truck,
  Filter,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Input } from '@/app/components/ui/input';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Label } from '@/app/components/ui/label';
import { toast } from 'sonner';
import type { InventoryItem, Batch as LegacyBatch } from '@/app/utils/mockData';
import {
  getAmbulances,
  getAmbulanceItems,
  getBatches,
  getBaseItems,
  getBases,
  getInventoryItems,
  getJumpBagItems,
  getJumpBags,
  getStockHistoryReport,
  type StockHistoryDisposed,
  type StockHistoryReport,
  type StockHistoryRow,
  type StockHistoryUsage,
  type Batch,
  type AmbulanceLite,
  type BaseItem,
  type BaseLocation,
  type HolderItem,
  type JumpBag,
  type JumpBagItem,
} from '@/app/services/inventory';

type Kind = 'warehouse' | 'base' | 'ambulance' | 'jump_bag';

type LowAlert = {
  kind: Kind;
  locationLabel: string;
  itemId: string;
  itemName: string;
  qty: number;
  minStock: number;
  unit: string;
  shortage: number;
};

type ExpiringAlert = {
  kind: Kind;
  locationLabel: string;
  itemId: string;
  itemName: string;
  closestExpiryDate: string;
  daysLeft: number;
  expiringQty: number;
  unit: string;
};

type ItemStockRow = {
  itemId: string;
  itemName: string;
  sku: string;
  unit: string;
  warehouse: number;
  bases: number;
  ambulances: number;
  jumpBags: number;
};

type ScopeState = Record<Kind, boolean>;

const EXPIRY_SENTINEL = '2099-12-31';
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function getExpiringWindowDays(period: 'monthly' | 'quarterly' | 'yearly'): number {
  // Period controls the expiry alert window for this report view.
  // (The daily email notification uses its own configured window.)
  switch (period) {
    case 'monthly':
      return 30;
    case 'quarterly':
      return 60;
    case 'yearly':
      return 180;
    default:
      return 60;
  }
}

function expiryToDaysLeft(expiryDate: string, nowMs: number): number | null {
  if (!expiryDate || expiryDate === EXPIRY_SENTINEL) return null;
  const d = new Date(expiryDate + 'T00:00:00');
  const t = d.getTime();
  if (!Number.isFinite(t)) return null;
  return Math.floor((t - nowMs) / MS_PER_DAY);
}

function sumBatches(bs: Batch[]): number {
  return bs.reduce((sum, b) => sum + b.quantity, 0);
}

function rowScopedStockTotal(r: ItemStockRow, sc: ScopeState): number {
  return (
    (sc.warehouse ? r.warehouse : 0) +
    (sc.base ? r.bases : 0) +
    (sc.ambulance ? r.ambulances : 0) +
    (sc.jump_bag ? r.jumpBags : 0)
  );
}

function pdfKindLabel(kind: Kind): string {
  switch (kind) {
    case 'warehouse':
      return 'Warehouse';
    case 'base':
      return 'Base';
    case 'ambulance':
      return 'Ambulance';
    case 'jump_bag':
      return 'Jump Bag';
    default:
      return kind;
  }
}

export function InventoryReportEnhanced() {
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const printDocRef = useRef<HTMLDivElement | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // UI-only development helper so you can verify the report changes when toggling options.
  // Enabled by default in dev builds, but can be toggled off.
  const [useMockData, setUseMockData] = useState<boolean>(() => {
    const env = import.meta.env.VITE_INVENTORY_REPORT_MOCK;
    if (typeof env === 'string' && env.length > 0) return env.toLowerCase() === 'true';
    return import.meta.env.DEV;
  });

  const didMountRef = useRef(false);

  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const invById = useMemo(() => new Map(inventoryItems.map((i) => [i.id, i])), [inventoryItems]);

  const [lowAlerts, setLowAlerts] = useState<LowAlert[]>([]);
  const [expiringAlerts, setExpiringAlerts] = useState<ExpiringAlert[]>([]);

  const [selectedReportType, setSelectedReportType] = useState<'summary' | 'detailed'>('summary');
  const [reportContent, setReportContent] = useState<'alerts' | 'stock_totals' | 'stock_history'>('alerts');
  const [scope, setScope] = useState<ScopeState>({
    warehouse: true,
    base: true,
    ambulance: true,
    jump_bag: true,
  });
  const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [search, setSearch] = useState('');

  const [stockRows, setStockRows] = useState<ItemStockRow[]>([]);
  const [historyRows, setHistoryRows] = useState<StockHistoryRow[]>([]);
  const [historyUsage, setHistoryUsage] = useState<StockHistoryUsage[]>([]);
  const [historyDisposed, setHistoryDisposed] = useState<StockHistoryDisposed[]>([]);
  const [historyStart, setHistoryStart] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [historyEnd, setHistoryEnd] = useState<string>(() => new Date().toISOString().slice(0, 10));

  function setScopeKey(key: Kind, checked: boolean) {
    setScope((prev) => {
      const next: ScopeState = { ...prev, [key]: checked };
      const anyOn = next.warehouse || next.base || next.ambulance || next.jump_bag;
      if (!anyOn) return prev;
      return next;
    });
  }

  const nowMs = useMemo(() => Date.now(), []);
  const expiringWindowDays = useMemo(() => getExpiringWindowDays(selectedPeriod), [selectedPeriod]);

  const periodLabel = useMemo(() => {
    switch (selectedPeriod) {
      case 'monthly':
        return 'January 2026';
      case 'quarterly':
        return 'Q1 2026';
      case 'yearly':
        return '2026';
      default:
        return '';
    }
  }, [selectedPeriod]);

  async function load() {
    setIsLoading(true);
    setError(null);
    setLowAlerts([]);
    setExpiringAlerts([]);
    setStockRows([]);
    setHistoryRows([]);
    setHistoryUsage([]);
    setHistoryDisposed([]);

    try {
      if (useMockData) {
        const now = new Date(nowMs);
        const nowIso = now.toISOString();
        const isoDate = (daysLeft: number) => {
          const d = new Date(nowMs + daysLeft * MS_PER_DAY);
          return d.toISOString().slice(0, 10);
        };

        const catalog: InventoryItem[] = [
          {
            id: 'itm_gloves',
            name: 'Latex Gloves',
            sku: 'GLV-LTX',
            category: 'equipment',
            currentStock: 8,
            minStock: 10,
            maxStock: 200,
            unit: 'pairs',
            location: 'Warehouse',
            supplier: 'MediSupply',
            cost: 0.5,
            lastUpdated: nowIso,
          },
          {
            id: 'itm_saline',
            name: 'Saline 500ml',
            sku: 'SAL-500',
            category: 'consumable',
            currentStock: 2,
            minStock: 5,
            maxStock: 400,
            unit: 'bottles',
            location: 'Warehouse',
            supplier: 'HealthCo',
            cost: 1.2,
            lastUpdated: nowIso,
          },
          {
            id: 'itm_bandage',
            name: 'Bandage Roll',
            sku: 'BDG-ROL',
            category: 'consumable',
            currentStock: 18,
            minStock: 15,
            maxStock: 300,
            unit: 'rolls',
            location: 'Warehouse',
            supplier: 'CarePlus',
            cost: 0.9,
            lastUpdated: nowIso,
          },
          {
            id: 'itm_aspirin',
            name: 'Aspirin 500mg',
            sku: 'ASP-500',
            category: 'medication',
            currentStock: 3,
            minStock: 4,
            maxStock: 250,
            unit: 'tablets',
            location: 'Warehouse',
            supplier: 'PharmaHub',
            cost: 0.2,
            lastUpdated: nowIso,
          },
        ];

        const catalogById = new Map(catalog.map((i) => [i.id, i]));

        // Low stock is fixed in mock mode (so it doesn't depend on Period).
        const lowAcc: LowAlert[] = [
          {
            kind: 'warehouse',
            locationLabel: 'Warehouse',
            itemId: 'itm_gloves',
            itemName: 'Latex Gloves',
            qty: 8,
            minStock: 10,
            unit: 'pairs',
            shortage: 2,
          },
          {
            kind: 'warehouse',
            locationLabel: 'Warehouse',
            itemId: 'itm_saline',
            itemName: 'Saline 500ml',
            qty: 2,
            minStock: 5,
            unit: 'bottles',
            shortage: 3,
          },
          {
            kind: 'base',
            locationLabel: 'Base: Harare Central',
            itemId: 'itm_bandage',
            itemName: 'Bandage Roll',
            qty: 13,
            minStock: 15,
            unit: 'rolls',
            shortage: 2,
          },
          {
            kind: 'ambulance',
            locationLabel: 'Ambulance: MARS-01',
            itemId: 'itm_aspirin',
            itemName: 'Aspirin 500mg',
            qty: 3,
            minStock: 4,
            unit: 'tablets',
            shortage: 1,
          },
          {
            kind: 'ambulance',
            locationLabel: 'Ambulance: MARS-01',
            itemId: 'itm_gloves',
            itemName: 'Latex Gloves',
            qty: 7,
            minStock: 10,
            unit: 'pairs',
            shortage: 3,
          },
          {
            kind: 'jump_bag',
            locationLabel: 'Jump Bag: JP-01',
            itemId: 'itm_saline',
            itemName: 'Saline 500ml',
            qty: 1,
            minStock: 5,
            unit: 'bottles',
            shortage: 4,
          },
        ];

        // Expiring soon changes with Period (30/60/180-day window).
        const expCandidates: Array<{
          kind: Kind;
          locationLabel: string;
          itemId: string;
          itemName: string;
          daysLeft: number;
          expiringQty: number;
        }> = [
          // Warehouse
          { kind: 'warehouse', locationLabel: 'Warehouse', itemId: 'itm_gloves', itemName: 'Latex Gloves', daysLeft: 10, expiringQty: 6 },
          { kind: 'warehouse', locationLabel: 'Warehouse', itemId: 'itm_saline', itemName: 'Saline 500ml', daysLeft: 40, expiringQty: 4 },
          { kind: 'warehouse', locationLabel: 'Warehouse', itemId: 'itm_bandage', itemName: 'Bandage Roll', daysLeft: 90, expiringQty: 8 },

          // Bases
          { kind: 'base', locationLabel: 'Base: Harare Central', itemId: 'itm_gloves', itemName: 'Latex Gloves', daysLeft: 20, expiringQty: 5 },
          { kind: 'base', locationLabel: 'Base: Harare Central', itemId: 'itm_bandage', itemName: 'Bandage Roll', daysLeft: 55, expiringQty: 6 },
          { kind: 'base', locationLabel: 'Base: Harare Central', itemId: 'itm_aspirin', itemName: 'Aspirin 500mg', daysLeft: 130, expiringQty: 10 },

          // Ambulances
          { kind: 'ambulance', locationLabel: 'Ambulance: MARS-01', itemId: 'itm_saline', itemName: 'Saline 500ml', daysLeft: 25, expiringQty: 3 },
          { kind: 'ambulance', locationLabel: 'Ambulance: MARS-01', itemId: 'itm_aspirin', itemName: 'Aspirin 500mg', daysLeft: 60, expiringQty: 2 },
          { kind: 'ambulance', locationLabel: 'Ambulance: MARS-01', itemId: 'itm_gloves', itemName: 'Latex Gloves', daysLeft: 170, expiringQty: 7 },

          // Jump bags
          { kind: 'jump_bag', locationLabel: 'Jump Bag: JP-01', itemId: 'itm_bandage', itemName: 'Bandage Roll', daysLeft: 15, expiringQty: 4 },
          { kind: 'jump_bag', locationLabel: 'Jump Bag: JP-01', itemId: 'itm_gloves', itemName: 'Latex Gloves', daysLeft: 65, expiringQty: 5 },
          { kind: 'jump_bag', locationLabel: 'Jump Bag: JP-01', itemId: 'itm_saline', itemName: 'Saline 500ml', daysLeft: 110, expiringQty: 2 },
        ];

        const expAcc: ExpiringAlert[] = expCandidates
          .filter((c) => c.daysLeft >= 0 && c.daysLeft <= expiringWindowDays)
          .map((c) => {
            const it = catalogById.get(c.itemId);
            return {
              kind: c.kind,
              locationLabel: c.locationLabel,
              itemId: c.itemId,
              itemName: c.itemName,
              closestExpiryDate: isoDate(c.daysLeft),
              daysLeft: c.daysLeft,
              expiringQty: c.expiringQty,
              unit: it?.unit ?? 'units',
            };
          });

        const mockStock: ItemStockRow[] = [
          { itemId: 'itm_gloves', itemName: 'Latex Gloves', sku: 'GLV-LTX', unit: 'pairs', warehouse: 8, bases: 11, ambulances: 7, jumpBags: 0 },
          { itemId: 'itm_saline', itemName: 'Saline 500ml', sku: 'SAL-500', unit: 'bottles', warehouse: 2, bases: 0, ambulances: 0, jumpBags: 1 },
          { itemId: 'itm_bandage', itemName: 'Bandage Roll', sku: 'BDG-ROL', unit: 'rolls', warehouse: 18, bases: 13, ambulances: 0, jumpBags: 4 },
          { itemId: 'itm_aspirin', itemName: 'Aspirin 500mg', sku: 'ASP-500', unit: 'tablets', warehouse: 3, bases: 0, ambulances: 3, jumpBags: 0 },
        ];

        setInventoryItems(catalog);
        setLowAlerts(lowAcc);
        setExpiringAlerts(expAcc);
        setStockRows(mockStock);

        const startDt = new Date(`${historyStart}T00:00:00`);
        const endDt = new Date(`${historyEnd}T23:59:59`);
        const timelineStart = new Date(nowMs - 90 * MS_PER_DAY); // last 3 months
        const isoAt = (daysAgo: number) => new Date(nowMs - daysAgo * MS_PER_DAY).toISOString();

        const baseline = new Map<string, number>([
          ['warehouse:itm_gloves', 55],
          ['warehouse:itm_saline', 24],
          ['warehouse:itm_bandage', 36],
          ['warehouse:itm_aspirin', 18],
          ['base:itm_gloves', 10],
          ['base:itm_bandage', 8],
          ['ambulance:itm_bandage', 5],
          ['ambulance:itm_aspirin', 4],
          ['jump_bag:itm_saline', 2],
        ]);

        type MockEvt = {
          at: string;
          kind: Kind;
          itemId: string;
          type: 'procurement' | 'transfer_in' | 'transfer_out' | 'usage' | 'disposal';
          qty: number;
          holder?: string;
          incidentId?: string;
          notes?: string;
        };
        const events: MockEvt[] = [
          { at: isoAt(84), kind: 'warehouse', itemId: 'itm_gloves', type: 'procurement', qty: 20 },
          { at: isoAt(82), kind: 'warehouse', itemId: 'itm_saline', type: 'procurement', qty: 12 },
          { at: isoAt(78), kind: 'warehouse', itemId: 'itm_gloves', type: 'transfer_out', qty: 8 },
          { at: isoAt(78), kind: 'base', itemId: 'itm_gloves', type: 'transfer_in', qty: 8, holder: 'Base: Harare Central' },
          { at: isoAt(72), kind: 'base', itemId: 'itm_gloves', type: 'usage', qty: 3, holder: 'Base: Harare Central', incidentId: 'INC101' },
          { at: isoAt(66), kind: 'warehouse', itemId: 'itm_bandage', type: 'transfer_out', qty: 6 },
          { at: isoAt(66), kind: 'ambulance', itemId: 'itm_bandage', type: 'transfer_in', qty: 6, holder: 'Ambulance: MARS-01' },
          { at: isoAt(61), kind: 'ambulance', itemId: 'itm_bandage', type: 'usage', qty: 2, holder: 'Ambulance: MARS-01', incidentId: 'INC112' },
          { at: isoAt(58), kind: 'ambulance', itemId: 'itm_bandage', type: 'disposal', qty: 1, holder: 'Ambulance: MARS-01', notes: 'Expired stock' },
          { at: isoAt(52), kind: 'warehouse', itemId: 'itm_saline', type: 'transfer_out', qty: 4 },
          { at: isoAt(52), kind: 'jump_bag', itemId: 'itm_saline', type: 'transfer_in', qty: 4, holder: 'Jump Bag: JP-01' },
          { at: isoAt(47), kind: 'jump_bag', itemId: 'itm_saline', type: 'usage', qty: 1, holder: 'Jump Bag: JP-01', incidentId: 'INC126' },
          { at: isoAt(38), kind: 'warehouse', itemId: 'itm_aspirin', type: 'transfer_out', qty: 5 },
          { at: isoAt(38), kind: 'ambulance', itemId: 'itm_aspirin', type: 'transfer_in', qty: 5, holder: 'Ambulance: MARS-01' },
          { at: isoAt(33), kind: 'ambulance', itemId: 'itm_aspirin', type: 'usage', qty: 2, holder: 'Ambulance: MARS-01', incidentId: 'INC141' },
          { at: isoAt(27), kind: 'warehouse', itemId: 'itm_gloves', type: 'procurement', qty: 10 },
          { at: isoAt(22), kind: 'base', itemId: 'itm_gloves', type: 'usage', qty: 2, holder: 'Base: Harare Central', incidentId: 'INC152' },
          { at: isoAt(18), kind: 'jump_bag', itemId: 'itm_saline', type: 'disposal', qty: 1, holder: 'Jump Bag: JP-01', notes: 'Broken seal' },
          { at: isoAt(12), kind: 'warehouse', itemId: 'itm_bandage', type: 'procurement', qty: 8 },
          { at: isoAt(7), kind: 'ambulance', itemId: 'itm_aspirin', type: 'usage', qty: 1, holder: 'Ambulance: MARS-01', incidentId: 'INC167' },
          // Additional heavy usage/disposal across the 3-month timeline
          { at: isoAt(80), kind: 'base', itemId: 'itm_bandage', type: 'usage', qty: 2, holder: 'Base: Harare Central', incidentId: 'INC099' },
          { at: isoAt(76), kind: 'base', itemId: 'itm_bandage', type: 'disposal', qty: 1, holder: 'Base: Harare Central', notes: 'Damaged packaging' },
          { at: isoAt(69), kind: 'jump_bag', itemId: 'itm_saline', type: 'usage', qty: 1, holder: 'Jump Bag: JP-01', incidentId: 'INC108' },
          { at: isoAt(64), kind: 'ambulance', itemId: 'itm_bandage', type: 'usage', qty: 1, holder: 'Ambulance: MARS-01', incidentId: 'INC114' },
          { at: isoAt(56), kind: 'base', itemId: 'itm_gloves', type: 'usage', qty: 2, holder: 'Base: Harare Central', incidentId: 'INC121' },
          { at: isoAt(54), kind: 'base', itemId: 'itm_gloves', type: 'disposal', qty: 1, holder: 'Base: Harare Central', notes: 'Contaminated pair pack' },
          { at: isoAt(49), kind: 'jump_bag', itemId: 'itm_saline', type: 'usage', qty: 1, holder: 'Jump Bag: JP-01', incidentId: 'INC128' },
          { at: isoAt(45), kind: 'ambulance', itemId: 'itm_aspirin', type: 'usage', qty: 1, holder: 'Ambulance: MARS-01', incidentId: 'INC133' },
          { at: isoAt(42), kind: 'ambulance', itemId: 'itm_aspirin', type: 'disposal', qty: 1, holder: 'Ambulance: MARS-01', notes: 'Crushed blister pack' },
          { at: isoAt(36), kind: 'base', itemId: 'itm_bandage', type: 'usage', qty: 2, holder: 'Base: Harare Central', incidentId: 'INC139' },
          { at: isoAt(31), kind: 'jump_bag', itemId: 'itm_saline', type: 'disposal', qty: 1, holder: 'Jump Bag: JP-01', notes: 'Temperature breach' },
          { at: isoAt(28), kind: 'ambulance', itemId: 'itm_bandage', type: 'usage', qty: 1, holder: 'Ambulance: MARS-01', incidentId: 'INC149' },
          { at: isoAt(24), kind: 'base', itemId: 'itm_gloves', type: 'usage', qty: 2, holder: 'Base: Harare Central', incidentId: 'INC153' },
          { at: isoAt(20), kind: 'base', itemId: 'itm_gloves', type: 'disposal', qty: 1, holder: 'Base: Harare Central', notes: 'Wet storage damage' },
          { at: isoAt(16), kind: 'jump_bag', itemId: 'itm_saline', type: 'usage', qty: 1, holder: 'Jump Bag: JP-01', incidentId: 'INC160' },
          { at: isoAt(14), kind: 'ambulance', itemId: 'itm_aspirin', type: 'usage', qty: 1, holder: 'Ambulance: MARS-01', incidentId: 'INC163' },
          { at: isoAt(11), kind: 'ambulance', itemId: 'itm_bandage', type: 'disposal', qty: 1, holder: 'Ambulance: MARS-01', notes: 'Opened but unused' },
          { at: isoAt(9), kind: 'base', itemId: 'itm_bandage', type: 'usage', qty: 1, holder: 'Base: Harare Central', incidentId: 'INC166' },
          { at: isoAt(6), kind: 'jump_bag', itemId: 'itm_saline', type: 'usage', qty: 1, holder: 'Jump Bag: JP-01', incidentId: 'INC169' },
          { at: isoAt(4), kind: 'jump_bag', itemId: 'itm_saline', type: 'disposal', qty: 1, holder: 'Jump Bag: JP-01', notes: 'Cap leakage' },
        ].filter((e) => new Date(e.at) >= timelineStart);

        const keys = new Set<string>([...baseline.keys(), ...events.map((e) => `${e.kind}:${e.itemId}`)]);
        const rows: StockHistoryRow[] = [];
        const usageRows: StockHistoryUsage[] = [];
        const disposedRows: StockHistoryDisposed[] = [];

        for (const key of keys) {
          const [kindRaw, itemId] = key.split(':');
          const kind = kindRaw as Kind;
          const item = catalogById.get(itemId);
          if (!item) continue;

          const evs = events
            .filter((e) => e.kind === kind && e.itemId === itemId)
            .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
          let runningQty = Math.max(0, baseline.get(key) ?? 0);
          let procuredIn = 0;
          let transferIn = 0;
          let transferOut = 0;
          let usedOut = 0;
          let disposedOut = 0;

          // Replay all events up to period start to establish opening balance,
          // never allowing the simulated stock to go below zero.
          for (const e of evs) {
            const at = new Date(e.at);
            if (at >= startDt) break;
            if (e.type === 'procurement' || e.type === 'transfer_in') {
              runningQty += e.qty;
            } else {
              const take = Math.min(runningQty, e.qty);
              runningQty -= take;
            }
          }
          const startQty = runningQty;

          // Apply in-period activity with stock guards:
          // if nothing is in stock, usage/disposal (and other outflows) consume 0.
          for (const e of evs) {
            const at = new Date(e.at);
            if (at < startDt || at > endDt) continue;

            if (e.type === 'procurement') {
              procuredIn += e.qty;
              runningQty += e.qty;
              continue;
            }
            if (e.type === 'transfer_in') {
              transferIn += e.qty;
              runningQty += e.qty;
              continue;
            }

            const take = Math.min(runningQty, e.qty);
            if (take <= 0) continue;
            runningQty -= take;

            if (e.type === 'transfer_out') {
              transferOut += take;
            } else if (e.type === 'usage') {
              usedOut += take;
              usageRows.push({
                itemId: e.itemId,
                kind: e.kind,
                holder: e.holder ?? pdfKindLabel(e.kind),
                incidentId: e.incidentId ?? null,
                quantity: take,
                at: e.at,
              });
            } else if (e.type === 'disposal') {
              disposedOut += take;
              disposedRows.push({
                itemId: e.itemId,
                kind: e.kind,
                holder: e.holder ?? pdfKindLabel(e.kind),
                quantity: take,
                at: e.at,
                notes: e.notes ?? null,
              });
            }
          }
          const endQty = Math.max(0, runningQty);

          if (startQty !== 0 || endQty !== 0 || inRange.length > 0) {
            rows.push({
              kind,
              itemId,
              itemName: item.name,
              sku: item.sku,
              unit: item.unit,
              startQty,
              procuredIn,
              transferIn,
              transferOut,
              usedOut,
              disposedOut,
              endQty,
            });
          }

        }

        const history: StockHistoryReport = {
          start: `${historyStart}T00:00:00Z`,
          end: `${historyEnd}T23:59:59Z`,
          rows: rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.itemName.localeCompare(b.itemName)),
          usage: usageRows.sort((a, b) => a.at.localeCompare(b.at)),
          disposed: disposedRows.sort((a, b) => a.at.localeCompare(b.at)),
        };

        setHistoryRows(history.rows);
        setHistoryUsage(history.usage);
        setHistoryDisposed(history.disposed);
        return;
      }

      const catalog = await getInventoryItems();
      setInventoryItems(catalog);
      const invMap = new Map(catalog.map((i) => [i.id, i]));

      const stockMap = new Map<string, { warehouse: number; bases: number; ambulances: number; jumpBags: number }>();
      for (const it of catalog) {
        stockMap.set(it.id, { warehouse: 0, bases: 0, ambulances: 0, jumpBags: 0 });
      }

      const lowAcc: LowAlert[] = [];
      const expAcc: ExpiringAlert[] = [];

      // ─── Warehouse (warehouse batches sum for qty + batch dates for expiry) ───
      await Promise.all(
        catalog.map(async (it) => {
          let bs: Batch[] = [];
          try {
            bs = await getBatches({ sourceType: 'warehouse', itemId: it.id });
          } catch {
            bs = [];
          }

          const whQty = sumBatches(bs);
          const s = stockMap.get(it.id);
          if (s) s.warehouse = whQty;

          if (it.minStock > 0 && whQty <= it.minStock) {
            lowAcc.push({
              kind: 'warehouse',
              locationLabel: 'Warehouse',
              itemId: it.id,
              itemName: it.name,
              qty: whQty,
              minStock: it.minStock,
              unit: it.unit,
              shortage: it.minStock - whQty,
            });
          }

          const windowBatches = bs
            .map((b) => ({ b, daysLeft: expiryToDaysLeft(b.expiryDate, nowMs) }))
            .filter((x) => x.daysLeft !== null)
            .filter((x) => (x.daysLeft as number) >= 0 && (x.daysLeft as number) <= expiringWindowDays)
            .sort((a, b) => (a.b.expiryDate < b.b.expiryDate ? -1 : 1));

          if (windowBatches.length) {
            const closest = windowBatches[0];
            const expiringQty = windowBatches.reduce((sum, x) => sum + x.b.quantity, 0);
            expAcc.push({
              kind: 'warehouse',
              locationLabel: 'Warehouse',
              itemId: it.id,
              itemName: it.name,
              closestExpiryDate: closest.b.expiryDate,
              daysLeft: closest.daysLeft as number,
              expiringQty,
              unit: it.unit,
            });
          }
        })
      );

      // ─── Bases ───
      const bases: BaseLocation[] = await getBases();
      for (const base of bases) {
        const holderItems: BaseItem[] = await getBaseItems(base.id);
        const tasks = holderItems
          .filter((hi) => invMap.has(hi.itemId))
          .map(async (hi) => {
            const it = invMap.get(hi.itemId);
            if (!it) return;

            if (it.minStock > 0 && hi.quantity <= it.minStock) {
              lowAcc.push({
                kind: 'base',
                locationLabel: `Base: ${base.name}`,
                itemId: it.id,
                itemName: it.name,
                qty: hi.quantity,
                minStock: it.minStock,
                unit: it.unit,
                shortage: it.minStock - hi.quantity,
              });
            }

            const sb = stockMap.get(it.id);
            if (sb) sb.bases += hi.quantity;

            if (hi.quantity <= 0) return; // no expiry batches to report

            let bs: Batch[] = [];
            try {
              bs = await getBatches({ sourceType: 'base', sourceId: base.id, itemId: it.id });
            } catch {
              bs = [];
            }

            const windowBatches = bs
              .map((b) => ({ b, daysLeft: expiryToDaysLeft(b.expiryDate, nowMs) }))
              .filter((x) => x.daysLeft !== null)
              .filter((x) => (x.daysLeft as number) >= 0 && (x.daysLeft as number) <= expiringWindowDays)
              .sort((a, b) => (a.b.expiryDate < b.b.expiryDate ? -1 : 1));

            if (!windowBatches.length) return;

            const closest = windowBatches[0];
            const expiringQty = windowBatches.reduce((sum, x) => sum + x.b.quantity, 0);
            expAcc.push({
              kind: 'base',
              locationLabel: `Base: ${base.name}`,
              itemId: it.id,
              itemName: it.name,
              closestExpiryDate: closest.b.expiryDate,
              daysLeft: closest.daysLeft as number,
              expiringQty,
              unit: it.unit,
            });
          });

        await Promise.all(tasks);
      }

      // ─── Ambulances ───
      const ambulances: AmbulanceLite[] = await getAmbulances();
      for (const amb of ambulances) {
        const holderItems: HolderItem[] = await getAmbulanceItems(amb.id);
        const tasks = holderItems
          .filter((hi) => invMap.has(hi.itemId))
          .map(async (hi) => {
            const it = invMap.get(hi.itemId);
            if (!it) return;

            if (it.minStock > 0 && hi.quantity <= it.minStock) {
              lowAcc.push({
                kind: 'ambulance',
                locationLabel: `Ambulance: ${amb.callSign}`,
                itemId: it.id,
                itemName: it.name,
                qty: hi.quantity,
                minStock: it.minStock,
                unit: it.unit,
                shortage: it.minStock - hi.quantity,
              });
            }

            const sa = stockMap.get(it.id);
            if (sa) sa.ambulances += hi.quantity;

            if (hi.quantity <= 0) return;

            let bs: Batch[] = [];
            try {
              bs = await getBatches({ sourceType: 'ambulance', sourceId: amb.id, itemId: it.id });
            } catch {
              bs = [];
            }

            const windowBatches = bs
              .map((b) => ({ b, daysLeft: expiryToDaysLeft(b.expiryDate, nowMs) }))
              .filter((x) => x.daysLeft !== null)
              .filter((x) => (x.daysLeft as number) >= 0 && (x.daysLeft as number) <= expiringWindowDays)
              .sort((a, b) => (a.b.expiryDate < b.b.expiryDate ? -1 : 1));

            if (!windowBatches.length) return;

            const closest = windowBatches[0];
            const expiringQty = windowBatches.reduce((sum, x) => sum + x.b.quantity, 0);
            expAcc.push({
              kind: 'ambulance',
              locationLabel: `Ambulance: ${amb.callSign}`,
              itemId: it.id,
              itemName: it.name,
              closestExpiryDate: closest.b.expiryDate,
              daysLeft: closest.daysLeft as number,
              expiringQty,
              unit: it.unit,
            });
          });

        await Promise.all(tasks);
      }

      // ─── Jump Bags ───
      const bags: JumpBag[] = await getJumpBags();
      for (const bag of bags) {
        const holderItems: JumpBagItem[] = await getJumpBagItems(bag.id);
        const tasks = holderItems
          .filter((hi) => invMap.has(hi.itemId))
          .map(async (hi) => {
            const it = invMap.get(hi.itemId);
            if (!it) return;

            if (it.minStock > 0 && hi.quantity <= it.minStock) {
              lowAcc.push({
                kind: 'jump_bag',
                locationLabel: `Jump Bag: ${bag.name}`,
                itemId: it.id,
                itemName: it.name,
                qty: hi.quantity,
                minStock: it.minStock,
                unit: it.unit,
                shortage: it.minStock - hi.quantity,
              });
            }

            const sj = stockMap.get(it.id);
            if (sj) sj.jumpBags += hi.quantity;

            if (hi.quantity <= 0) return;

            let bs: Batch[] = [];
            try {
              bs = await getBatches({ sourceType: 'jump_bag', sourceId: bag.id, itemId: it.id });
            } catch {
              bs = [];
            }

            const windowBatches = bs
              .map((b) => ({ b, daysLeft: expiryToDaysLeft(b.expiryDate, nowMs) }))
              .filter((x) => x.daysLeft !== null)
              .filter((x) => (x.daysLeft as number) >= 0 && (x.daysLeft as number) <= expiringWindowDays)
              .sort((a, b) => (a.b.expiryDate < b.b.expiryDate ? -1 : 1));

            if (!windowBatches.length) return;

            const closest = windowBatches[0];
            const expiringQty = windowBatches.reduce((sum, x) => sum + x.b.quantity, 0);
            expAcc.push({
              kind: 'jump_bag',
              locationLabel: `Jump Bag: ${bag.name}`,
              itemId: it.id,
              itemName: it.name,
              closestExpiryDate: closest.b.expiryDate,
              daysLeft: closest.daysLeft as number,
              expiringQty,
              unit: it.unit,
            });
          });

        await Promise.all(tasks);
      }

      const builtStock: ItemStockRow[] = catalog.map((it) => {
        const s = stockMap.get(it.id)!;
        return {
          itemId: it.id,
          itemName: it.name,
          sku: it.sku,
          unit: it.unit,
          warehouse: s.warehouse,
          bases: s.bases,
          ambulances: s.ambulances,
          jumpBags: s.jumpBags,
        };
      });

      setLowAlerts(lowAcc);
      setExpiringAlerts(expAcc);
      setStockRows(builtStock);

      // Stock history (period) pulls from backend ledger when needed.
      if (reportContent === 'stock_history') {
        const rep = await getStockHistoryReport({
          start: historyStart,
          end: historyEnd,
          includeWarehouse: scope.warehouse,
          includeBases: scope.base,
          includeAmbulances: scope.ambulance,
          includeJumpBags: scope.jump_bag,
        });
        setHistoryRows(rep.rows);
        setHistoryUsage(rep.usage);
        setHistoryDisposed(rep.disposed);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load inventory report');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    // Auto-refresh the report when key report options change.
    if (!didMountRef.current) {
      didMountRef.current = true;
      void load();
      return;
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    useMockData,
    selectedPeriod,
    reportContent,
    historyStart,
    historyEnd,
    scope.warehouse,
    scope.base,
    scope.ambulance,
    scope.jump_bag,
  ]);

  const lowAlertsScoped = useMemo(
    () => lowAlerts.filter((a) => scope[a.kind]),
    [lowAlerts, scope.warehouse, scope.base, scope.ambulance, scope.jump_bag],
  );

  const expiringAlertsScoped = useMemo(
    () => expiringAlerts.filter((a) => scope[a.kind]),
    [expiringAlerts, scope.warehouse, scope.base, scope.ambulance, scope.jump_bag],
  );

  const lowFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return lowAlertsScoped;
    return lowAlertsScoped.filter(
      (r) =>
        r.itemName.toLowerCase().includes(q) ||
        r.itemId.toLowerCase().includes(q) ||
        r.locationLabel.toLowerCase().includes(q),
    );
  }, [lowAlertsScoped, search]);

  const expFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return expiringAlertsScoped;
    return expiringAlertsScoped.filter(
      (r) =>
        r.itemName.toLowerCase().includes(q) ||
        r.itemId.toLowerCase().includes(q) ||
        r.locationLabel.toLowerCase().includes(q),
    );
  }, [expiringAlertsScoped, search]);

  const stockFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = stockRows;
    if (q) {
      rows = stockRows.filter(
        (r) =>
          r.itemName.toLowerCase().includes(q) ||
          r.itemId.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q),
      );
    }
    return rows.filter((r) => rowScopedStockTotal(r, scope) > 0);
  }, [stockRows, search, scope.warehouse, scope.base, scope.ambulance, scope.jump_bag]);

  const stockColumnTotals = useMemo(
    () => ({
      warehouse: stockRows.reduce((s, r) => s + r.warehouse, 0),
      bases: stockRows.reduce((s, r) => s + r.bases, 0),
      ambulances: stockRows.reduce((s, r) => s + r.ambulances, 0),
      jumpBags: stockRows.reduce((s, r) => s + r.jumpBags, 0),
    }),
    [stockRows],
  );

  const scopedStockUnitsGrand = useMemo(
    () =>
      (scope.warehouse ? stockColumnTotals.warehouse : 0) +
      (scope.base ? stockColumnTotals.bases : 0) +
      (scope.ambulance ? stockColumnTotals.ambulances : 0) +
      (scope.jump_bag ? stockColumnTotals.jumpBags : 0),
    [stockColumnTotals, scope.warehouse, scope.base, scope.ambulance, scope.jump_bag],
  );

  const groupedLow = useMemo(() => {
    const byKind: Record<Kind, LowAlert[]> = { warehouse: [], base: [], ambulance: [], jump_bag: [] };
    for (const a of lowFiltered) byKind[a.kind].push(a);
    return byKind;
  }, [lowFiltered]);

  const groupedExp = useMemo(() => {
    const byKind: Record<Kind, ExpiringAlert[]> = { warehouse: [], base: [], ambulance: [], jump_bag: [] };
    for (const a of expFiltered) byKind[a.kind].push(a);
    return byKind;
  }, [expFiltered]);

  const totalLow = lowAlertsScoped.length;
  const totalExpiring = expiringAlertsScoped.length;

  const totalValueNow = useMemo(() => {
    // Best-effort: value from catalog currentStock (warehouse-based). Location-specific value isn't available.
    return inventoryItems.reduce((sum, item) => sum + item.cost * item.currentStock, 0);
  }, [inventoryItems]);
  const reportNameLabel = useMemo(
    () =>
      reportContent === 'stock_totals'
        ? 'Stock totals by location'
        : reportContent === 'stock_history'
          ? 'Stock history (period)'
          : 'Alerts (low & expiring)',
    [reportContent],
  );
  const generatedAtLabel = useMemo(() => new Date().toLocaleString(), []);

  const handlePrint = () => window.print();

  async function handleExportPdf() {
    if (isLoading) return;
    setIsExportingPdf(true);
    try {
      if (!printDocRef.current) {
        throw new Error('Printable report not ready');
      }
      const [{ jsPDF }, html2canvasMod] = await Promise.all([import('jspdf'), import('html2canvas')]);
      const html2canvas = html2canvasMod.default;

      const paper = (import.meta.env.VITE_REPORT_PDF_PAPER || 'a4').toLowerCase() === 'letter' ? 'letter' : 'a4';
      const contentSlug =
        reportContent === 'stock_totals' ? 'stocktotals' : reportContent === 'stock_history' ? 'stockhistory' : 'alerts';
      const reportSlug = selectedReportType === 'summary' ? 'summary' : 'detailed';
      const safe = `inventory-report-${contentSlug}-${reportSlug}-${new Date().toISOString().slice(0, 10)}.pdf`;

      // Clone print document template and render offscreen.
      const host = document.createElement('div');
      host.setAttribute(
        'style',
        'position:fixed; left:-100000px; top:0; width:8.5in; background:#fff; z-index:-1; pointer-events:none;',
      );
      const cloned = printDocRef.current.cloneNode(true) as HTMLDivElement;
      cloned.className = 'print-doc';
      host.appendChild(cloned);
      document.body.appendChild(host);

      await new Promise((r) => setTimeout(r, 40));
      const canvas = await html2canvas(cloned, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false,
      });
      document.body.removeChild(host);

      const imgData = canvas.toDataURL('image/png');
      const pxW = canvas.width;
      const pxH = canvas.height;

      const orientation = pxW > pxH * 1.15 ? 'landscape' : 'portrait';
      const doc = new jsPDF({ orientation, unit: 'mm', format: paper });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 15;
      const footerH = 8;
      const usableW = pageW - margin * 2;
      const usableH = pageH - margin * 2 - footerH;

      const fullImgH = (pxH * usableW) / pxW;
      const totalPages = Math.max(1, Math.ceil(fullImgH / usableH));
      const generatedAt = generatedAtLabel;
      const reportName = reportNameLabel;

      for (let i = 0; i < totalPages; i += 1) {
        if (i > 0) doc.addPage();
        const yOffset = -i * usableH;
        doc.addImage(imgData, 'PNG', margin, margin + yOffset, usableW, fullImgH, undefined, 'FAST');
        doc.setDrawColor(160);
        doc.setLineWidth(0.2);
        doc.line(margin, pageH - footerH - 1, pageW - margin, pageH - footerH - 1);
        doc.setFontSize(8);
        doc.text(`${reportName} | Generated ${generatedAt}`, margin, pageH - 4.5);
        doc.text(`Page ${i + 1} of ${totalPages}`, pageW - margin, pageH - 4.5, { align: 'right' });
      }

      doc.save(safe);
      toast.success('PDF downloaded');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to export PDF');
    } finally {
      setIsExportingPdf(false);
    }
  }

  const renderLowTable = (rows: LowAlert[], maxRows: number = 8) => (
    <div className="rounded-md border bg-white overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead>Item</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Current</TableHead>
            <TableHead className="text-right">Min</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-gray-500 py-6">
                No low stock alerts.
              </TableCell>
            </TableRow>
          ) : (
            rows.slice(0, maxRows).map((r) => (
              <TableRow key={`${r.kind}:${r.locationLabel}:${r.itemId}`}>
                <TableCell>
                  <div className="font-medium text-gray-900">{r.itemName}</div>
                  <div className="text-xs text-gray-500">{r.itemId}</div>
                </TableCell>
                <TableCell className="text-sm">{r.locationLabel}</TableCell>
                <TableCell className="text-right font-semibold">
                  {r.qty} <span className="text-xs text-gray-500 font-normal">{r.unit}</span>
                </TableCell>
                <TableCell className="text-right">
                  {r.minStock} <span className="text-xs text-gray-500 font-normal">{r.unit}</span>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  const renderExpTable = (rows: ExpiringAlert[], maxRows: number = 8) => (
    <div className="rounded-md border bg-white overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead>Item</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Closest Expiry</TableHead>
            <TableHead className="text-right">Days</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-gray-500 py-6">
                No expiring soon alerts.
              </TableCell>
            </TableRow>
          ) : (
            rows
              .slice(0, maxRows)
              .map((r) => (
                <TableRow key={`${r.kind}:${r.locationLabel}:${r.itemId}:${r.closestExpiryDate}`}>
                  <TableCell>
                    <div className="font-medium text-gray-900">{r.itemName}</div>
                    <div className="text-xs text-gray-500">{r.itemId}</div>
                    <div className="text-xs text-gray-500 mt-1">Qty in window: {r.expiringQty} {r.unit}</div>
                  </TableCell>
                  <TableCell className="text-sm">{r.locationLabel}</TableCell>
                  <TableCell className="font-medium">{r.closestExpiryDate}</TableCell>
                  <TableCell className="text-right font-semibold">{r.daysLeft}</TableCell>
                </TableRow>
              ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  const locationCard = (kind: Kind) => {
    const title =
      kind === 'warehouse'
        ? 'Warehouse'
        : kind === 'base'
          ? 'Bases'
          : kind === 'ambulance'
            ? 'Ambulances'
            : 'Jump Bags';

    const Icon =
      kind === 'warehouse'
        ? Package
        : kind === 'base'
          ? Building2
          : kind === 'ambulance'
            ? Truck
            : BriefcaseMedical;

    const lowRows = groupedLow[kind].sort((a, b) => a.qty - b.qty);
    const expRows = groupedExp[kind].sort((a, b) => a.daysLeft - b.daysLeft);

    return (
      <Card className="border-l-4 border-l-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-red-600" />
            {title} Alerts
          </CardTitle>
          <CardDescription>
            Low stock: {lowRows.length} • Expiring soon: {expRows.length} (&lt;= {expiringWindowDays} days)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span className="font-medium">Low Stock</span>
            </div>
            {renderLowTable(lowRows)}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="h-4 w-4 text-red-600" />
              <span className="font-medium">Expiring Soon</span>
            </div>
            {renderExpTable(expRows)}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="p-6 print:p-0">
      <style>{`
        .print-doc {
          width: 7.5in;
          margin: 0 auto;
          font-family: "Times New Roman", Georgia, serif;
          font-size: 9.5pt;
          line-height: 1.25;
          color: #111;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .print-header {
          border-bottom: 1px solid #000;
          padding-bottom: 4px;
          margin-bottom: 8px;
        }
        .print-title {
          font-size: 11pt;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          margin-bottom: 2px;
        }
        .print-meta-line {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          font-size: 9pt;
          white-space: nowrap;
        }
        .print-page::after { content: counter(page); }
        .print-summary {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 8px;
        }
        .print-kv {
          border: 1px solid #ddd;
          padding: 4px 6px;
          background: #f5f5f5;
        }
        .print-kv-row {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 8px;
          padding: 1px 0;
        }
        .print-section {
          margin-top: 8px;
          break-inside: avoid;
          page-break-inside: avoid;
        }
        .print-section-title {
          font-size: 10pt;
          font-weight: 700;
          text-transform: uppercase;
          border-top: 1px solid #bbb;
          border-bottom: 1px solid #bbb;
          background: #f5f5f5;
          padding: 4px 6px;
          margin-bottom: 4px;
        }
        .print-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .print-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          font-size: 9pt;
        }
        .print-table th {
          text-align: left;
          font-weight: 700;
          border-bottom: 1px solid #bbb;
          background: #f5f5f5;
          padding: 6px 8px;
          white-space: nowrap;
        }
        .print-table td {
          border-bottom: 0.6px solid #d0d0d0;
          padding: 6px 8px;
          vertical-align: top;
          word-wrap: break-word;
        }
        .print-table tr:nth-child(even) td { background: #fafafa; }
        .print-table tr {
          break-inside: avoid;
          page-break-inside: avoid;
        }
        .print-right { text-align: right; }
        .print-muted {
          font-size: 8.3pt;
          color: #555;
        }
        .print-urgent {
          font-weight: 700;
        }
        .print-footer {
          display: none;
        }

        @media print {
          @page {
            size: auto;
            margin: 12mm;
          }
          html, body {
            background: #fff !important;
            color: #000 !important;
          }
          .print-doc {
            padding-bottom: 10mm;
          }
          .print-footer {
            display: flex;
            position: fixed;
            left: 12mm;
            right: 12mm;
            bottom: 5mm;
            justify-content: space-between;
            align-items: center;
            border-top: 1px solid #a0a0a0;
            padding-top: 2mm;
            font-size: 8pt;
            background: #fff;
          }
          .report-print-card {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .report-print-overflow {
            overflow: visible !important;
            max-height: none !important;
          }
          .report-print-table-wrap {
            overflow: visible !important;
          }
        }
      `}</style>
      <div className="space-y-6 print:hidden">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack} className="print:hidden">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inventory Report</h1>
            <p className="text-gray-500 mt-1">
              {selectedReportType === 'summary' ? 'Summary Report' : 'Detailed Report'} —{' '}
              {reportContent === 'stock_totals'
                ? 'Stock totals by location'
                : reportContent === 'stock_history'
                  ? 'Stock history (period)'
                  : 'Alerts (low & expiring)'} — {periodLabel}
            </p>
          </div>
        </div>

        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={handlePrint} disabled={isLoading}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button
            className="bg-red-600 hover:bg-red-700"
            onClick={() => void handleExportPdf()}
            disabled={isLoading || isExportingPdf}
          >
            <Download className="h-4 w-4 mr-2" />
            {isExportingPdf ? 'Exporting…' : 'Export PDF'}
          </Button>
        </div>
      </div>

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-blue-600" />
            Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Report Type</label>
              <Select value={selectedReportType} onValueChange={(v) => setSelectedReportType(v as typeof selectedReportType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="summary">Summary</SelectItem>
                  <SelectItem value="detailed">Detailed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Report content</label>
              <Select value={reportContent} onValueChange={(v) => setReportContent(v as typeof reportContent)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alerts">Alerts (low & expiring)</SelectItem>
                  <SelectItem value="stock_totals">Stock totals by location</SelectItem>
                  <SelectItem value="stock_history">Stock history (period)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Period</label>
              <Select value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as typeof selectedPeriod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Search</label>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter item name, id, SKU…" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 border-t border-gray-100">
            <span className="text-sm font-medium text-gray-700">Include</span>
            <Label className="flex items-center gap-2 font-normal cursor-pointer">
              <Checkbox checked={scope.warehouse} onCheckedChange={(c) => setScopeKey('warehouse', c === true)} />
              Warehouse
            </Label>
            <Label className="flex items-center gap-2 font-normal cursor-pointer">
              <Checkbox checked={scope.base} onCheckedChange={(c) => setScopeKey('base', c === true)} />
              Bases
            </Label>
            <Label className="flex items-center gap-2 font-normal cursor-pointer">
              <Checkbox checked={scope.ambulance} onCheckedChange={(c) => setScopeKey('ambulance', c === true)} />
              Ambulances
            </Label>
            <Label className="flex items-center gap-2 font-normal cursor-pointer">
              <Checkbox checked={scope.jump_bag} onCheckedChange={(c) => setScopeKey('jump_bag', c === true)} />
              Jump bags
            </Label>
          </div>

          {reportContent === 'stock_history' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-gray-100">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Start date</label>
                <Input type="date" value={historyStart} onChange={(e) => setHistoryStart(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">End date</label>
                <Input type="date" value={historyEnd} onChange={(e) => setHistoryEnd(e.target.value)} />
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <Card>
          <CardContent className="pt-6 text-sm text-red-600">{error}</CardContent>
        </Card>
      ) : null}

      {reportContent === 'stock_totals' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Package className="h-4 w-4" />
                Catalog items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{inventoryItems.length}</div>
              <p className="text-xs text-gray-500 mt-1">In master list</p>
            </CardContent>
          </Card>
          {scope.warehouse ? (
            <Card className="border-l-4 border-l-slate-600">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Warehouse
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-800">{stockColumnTotals.warehouse.toLocaleString()}</div>
                <p className="text-xs text-gray-500 mt-1">Total units</p>
              </CardContent>
            </Card>
          ) : null}
          {scope.base ? (
            <Card className="border-l-4 border-l-indigo-600">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Bases
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-indigo-800">{stockColumnTotals.bases.toLocaleString()}</div>
                <p className="text-xs text-gray-500 mt-1">Total units (all bases)</p>
              </CardContent>
            </Card>
          ) : null}
          {scope.ambulance ? (
            <Card className="border-l-4 border-l-cyan-600">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <Truck className="h-4 w-4" />
                  Ambulances
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-cyan-800">{stockColumnTotals.ambulances.toLocaleString()}</div>
                <p className="text-xs text-gray-500 mt-1">Total units (all ambulances)</p>
              </CardContent>
            </Card>
          ) : null}
          {scope.jump_bag ? (
            <Card className="border-l-4 border-l-violet-600">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                  <BriefcaseMedical className="h-4 w-4" />
                  Jump bags
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-violet-800">{stockColumnTotals.jumpBags.toLocaleString()}</div>
                <p className="text-xs text-gray-500 mt-1">Total units (all bags)</p>
              </CardContent>
            </Card>
          ) : null}
          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-green-600" />
                Total (selected)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">{scopedStockUnitsGrand.toLocaleString()}</div>
              <p className="text-xs text-gray-500 mt-1">Units in included locations</p>
            </CardContent>
          </Card>
        </div>
      ) : reportContent === 'stock_history' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Period
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold text-gray-900">{historyStart} → {historyEnd}</div>
              <p className="text-xs text-gray-500 mt-1">Selected date range</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-green-600" />
                Still there
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">{historyRows.reduce((s, r) => s + r.endQty, 0)}</div>
              <p className="text-xs text-gray-500 mt-1">Total ending units (rows)</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-amber-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Utilised
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-700">{historyUsage.reduce((s, r) => s + r.quantity, 0)}</div>
              <p className="text-xs text-gray-500 mt-1">Total used out</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Disposed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-700">{historyDisposed.reduce((s, r) => s + r.quantity, 0)}</div>
              <p className="text-xs text-gray-500 mt-1">Total disposed out</p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Package className="h-4 w-4" />
                Total Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{inventoryItems.length}</div>
              <p className="text-xs text-gray-500 mt-1">Catalog items</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-red-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Low Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{totalLow}</div>
              <p className="text-xs text-gray-500 mt-1">Included locations only</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-amber-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-500" />
                Expiring Soon
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-600">{totalExpiring}</div>
              <p className="text-xs text-gray-500 mt-1">Within {expiringWindowDays} days</p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-600" />
                Total Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">${totalValueNow.toLocaleString()}</div>
              <p className="text-xs text-gray-500 mt-1">Warehouse-based best-effort</p>
            </CardContent>
          </Card>
        </div>
      )}

      {reportContent === 'stock_totals' ? (
        <Card className="report-print-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              Stock by location
            </CardTitle>
            <CardDescription>
              Per-item quantities: warehouse (batch totals), bases, ambulances, and jump bags. Rows are hidden when the
              total is zero across selected locations.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto report-print-table-wrap report-print-overflow">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">SKU</TableHead>
                  {scope.warehouse ? <TableHead className="text-right">Warehouse</TableHead> : null}
                  {scope.base ? <TableHead className="text-right">Bases</TableHead> : null}
                  {scope.ambulance ? <TableHead className="text-right">Ambulances</TableHead> : null}
                  {scope.jump_bag ? <TableHead className="text-right">Jump bags</TableHead> : null}
                  <TableHead className="text-right">Total (scope)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stockFiltered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3 + [scope.warehouse, scope.base, scope.ambulance, scope.jump_bag].filter(Boolean).length}
                      className="text-center text-gray-500 py-8"
                    >
                      No rows match your filters or there is no stock in the selected locations.
                    </TableCell>
                  </TableRow>
                ) : (
                  stockFiltered.map((r) => (
                    <TableRow key={r.itemId}>
                      <TableCell>
                        <div className="font-medium text-gray-900">{r.itemName}</div>
                        <div className="text-xs text-gray-500">{r.unit}</div>
                      </TableCell>
                      <TableCell className="text-right text-sm">{r.sku}</TableCell>
                      {scope.warehouse ? <TableCell className="text-right font-medium">{r.warehouse}</TableCell> : null}
                      {scope.base ? <TableCell className="text-right font-medium">{r.bases}</TableCell> : null}
                      {scope.ambulance ? <TableCell className="text-right font-medium">{r.ambulances}</TableCell> : null}
                      {scope.jump_bag ? <TableCell className="text-right font-medium">{r.jumpBags}</TableCell> : null}
                      <TableCell className="text-right font-semibold">{rowScopedStockTotal(r, scope)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : reportContent === 'stock_history' ? (
        <div className="space-y-4">
          <Card className="report-print-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-blue-600" />
                Still there (ending balances)
              </CardTitle>
              <CardDescription>Ending stock within the selected date range, grouped by location type.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto report-print-table-wrap report-print-overflow">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Location type</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Start</TableHead>
                    <TableHead className="text-right">Restock</TableHead>
                    <TableHead className="text-right">Used</TableHead>
                    <TableHead className="text-right">Disposed</TableHead>
                    <TableHead className="text-right">End</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historyRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                        No history rows for this period/scope.
                      </TableCell>
                    </TableRow>
                  ) : (
                    historyRows.map((r) => (
                      <TableRow key={`${r.kind}:${r.itemId}`}>
                        <TableCell className="text-sm">{pdfKindLabel(r.kind)}</TableCell>
                        <TableCell>
                          <div className="font-medium text-gray-900">{r.itemName}</div>
                          <div className="text-xs text-gray-500">{r.itemId} • {r.sku}</div>
                        </TableCell>
                        <TableCell className="text-right font-medium">{r.startQty}</TableCell>
                        <TableCell className="text-right font-medium">{r.procuredIn + r.transferIn}</TableCell>
                        <TableCell className="text-right font-medium">{r.usedOut}</TableCell>
                        <TableCell className="text-right font-medium">{r.disposedOut}</TableCell>
                        <TableCell className="text-right font-semibold">{r.endQty} <span className="text-xs text-gray-500 font-normal">{r.unit}</span></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="report-print-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  Utilised (with incident numbers)
                </CardTitle>
                <CardDescription>Consumption from holders linked to incidents.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto report-print-table-wrap report-print-overflow">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Item</TableHead>
                      <TableHead>Holder</TableHead>
                      <TableHead>Incident</TableHead>
                      <TableHead>When</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyUsage.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                          No utilisation entries.
                        </TableCell>
                      </TableRow>
                    ) : (
                      historyUsage.map((u, idx) => (
                        <TableRow key={`${u.itemId}:${u.at}:${idx}`}>
                          <TableCell className="text-sm font-medium">{u.itemId}</TableCell>
                          <TableCell className="text-sm">{u.holder}</TableCell>
                          <TableCell className="text-sm font-medium">{u.incidentId ?? '—'}</TableCell>
                          <TableCell className="text-sm">{new Date(u.at).toLocaleString()}</TableCell>
                          <TableCell className="text-right font-semibold">{u.quantity}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="report-print-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  Disposed
                </CardTitle>
                <CardDescription>Disposed stock removed from holders.</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto report-print-table-wrap report-print-overflow">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Item</TableHead>
                      <TableHead>Holder</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead>When</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyDisposed.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                          No disposal entries.
                        </TableCell>
                      </TableRow>
                    ) : (
                      historyDisposed.map((d, idx) => (
                        <TableRow key={`${d.itemId}:${d.at}:${idx}`}>
                          <TableCell className="text-sm font-medium">{d.itemId}</TableCell>
                          <TableCell className="text-sm">{d.holder}</TableCell>
                          <TableCell className="text-sm text-gray-600">{d.notes ?? '—'}</TableCell>
                          <TableCell className="text-sm">{new Date(d.at).toLocaleString()}</TableCell>
                          <TableCell className="text-right font-semibold">{d.quantity}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {scope.warehouse ? locationCard('warehouse') : null}
            {scope.base ? locationCard('base') : null}
            {scope.ambulance ? locationCard('ambulance') : null}
            {scope.jump_bag ? locationCard('jump_bag') : null}
          </div>

          {selectedReportType === 'detailed' && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    Low Stock Alerts (All)
                  </CardTitle>
                  <CardDescription>All items that are at/below minimum stock</CardDescription>
                </CardHeader>
                <CardContent>{renderLowTable(lowFiltered, 50)}</CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-amber-500" />
                    Expiring Soon Alerts (All)
                  </CardTitle>
                  <CardDescription>
                    Items expiring within {expiringWindowDays} days (closest expiry shown)
                  </CardDescription>
                </CardHeader>
                <CardContent>{renderExpTable(expFiltered, 50)}</CardContent>
              </Card>
            </div>
          )}
        </>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-sm text-gray-500 space-y-1">
            <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
            <p>MARS EMS Management Platform - Inventory Report</p>
          </div>
        </CardContent>
      </Card>
      </div>

      <div ref={printDocRef} className="hidden print:block print-doc">
        <div className="print-header">
          <div className="print-title">MARS EMS Management Platform - Inventory Report</div>
          <div className="print-meta-line">
            <span>
              {selectedReportType === 'summary' ? 'Summary' : 'Detailed'} |{' '}
              {reportContent === 'stock_totals'
                ? 'Stock totals by location'
                : reportContent === 'stock_history'
                  ? 'Stock history (period)'
                  : 'Alerts (low & expiring)'} | Period: {periodLabel}
            </span>
            <span>Page <span className="print-page" /></span>
          </div>
          <div className="print-meta-line">
            <span>Generated: {generatedAtLabel}</span>
            <span />
          </div>
        </div>

        <div className="print-summary">
          <div className="print-kv">
            <div className="print-kv-row"><span>Total Items</span><strong>{inventoryItems.length}</strong></div>
            <div className="print-kv-row"><span>Total Value</span><strong>${totalValueNow.toLocaleString()}</strong></div>
            <div className="print-kv-row"><span>Low Stock Alerts</span><strong>{totalLow}</strong></div>
            <div className="print-kv-row"><span>Expiring Soon</span><strong>{totalExpiring}</strong></div>
          </div>
          <div className="print-kv">
            <div className="print-kv-row"><span>Warehouse Units</span><strong>{stockColumnTotals.warehouse}</strong></div>
            <div className="print-kv-row"><span>Bases Units</span><strong>{stockColumnTotals.bases}</strong></div>
            <div className="print-kv-row"><span>Ambulances Units</span><strong>{stockColumnTotals.ambulances}</strong></div>
            <div className="print-kv-row"><span>Jump Bags Units</span><strong>{stockColumnTotals.jumpBags}</strong></div>
          </div>
        </div>

        {reportContent === 'stock_totals' && (
          <div className="print-section">
            <div className="print-section-title">Stock Totals by Location</div>
            <table className="print-table">
              <thead>
                <tr>
                  <th>Item</th><th>SKU</th>
                  {scope.warehouse ? <th className="print-right">Warehouse</th> : null}
                  {scope.base ? <th className="print-right">Bases</th> : null}
                  {scope.ambulance ? <th className="print-right">Ambulances</th> : null}
                  {scope.jump_bag ? <th className="print-right">Jump Bags</th> : null}
                  <th className="print-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {stockFiltered.map((r) => (
                  <tr key={`pstk-${r.itemId}`}>
                    <td>{r.itemName}</td>
                    <td>{r.sku}</td>
                    {scope.warehouse ? <td className="print-right">{r.warehouse}</td> : null}
                    {scope.base ? <td className="print-right">{r.bases}</td> : null}
                    {scope.ambulance ? <td className="print-right">{r.ambulances}</td> : null}
                    {scope.jump_bag ? <td className="print-right">{r.jumpBags}</td> : null}
                    <td className="print-right">{rowScopedStockTotal(r, scope)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportContent === 'alerts' && (
          <div className="print-grid-2">
            <div className="print-section">
              <div className="print-section-title">Low Stock Alerts</div>
              <table className="print-table">
                <colgroup>
                  <col style={{ width: '35%' }} />
                  <col style={{ width: '35%' }} />
                  <col style={{ width: '15%' }} />
                  <col style={{ width: '15%' }} />
                </colgroup>
                <thead><tr><th>Item</th><th>Location</th><th className="print-right">Current</th><th className="print-right">Min</th></tr></thead>
                <tbody>
                  {lowFiltered.map((r, idx) => (
                    <tr key={`plow-${idx}`}>
                      <td>{r.itemName}<div className="print-muted">{r.itemId}</div></td>
                      <td>{r.locationLabel}</td>
                      <td className="print-right">{r.qty}</td>
                      <td className="print-right">{r.minStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="print-section">
              <div className="print-section-title">Expiring Soon</div>
              <table className="print-table">
                <colgroup>
                  <col style={{ width: '38%' }} />
                  <col style={{ width: '30%' }} />
                  <col style={{ width: '20%' }} />
                  <col style={{ width: '12%' }} />
                </colgroup>
                <thead><tr><th>Item</th><th>Location</th><th>Expiry</th><th className="print-right">Days</th></tr></thead>
                <tbody>
                  {expFiltered.map((r, idx) => (
                    <tr key={`pexp-${idx}`}>
                      <td>{r.itemName}<div className="print-muted">{r.itemId}</div></td>
                      <td>{r.locationLabel}</td>
                      <td>{r.closestExpiryDate}</td>
                      <td className={`print-right ${r.daysLeft <= 30 ? 'print-urgent' : ''}`}>{r.daysLeft}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportContent === 'stock_history' && (
          <>
            <div className="print-section">
              <div className="print-section-title">Still There (Ending Balances)</div>
              <table className="print-table">
                <thead><tr><th>Type</th><th>Item</th><th className="print-right">Start</th><th className="print-right">Restock</th><th className="print-right">Used</th><th className="print-right">Disposed</th><th className="print-right">End</th></tr></thead>
                <tbody>
                  {historyRows.map((r, idx) => (
                    <tr key={`phst-${idx}`}>
                      <td>{pdfKindLabel(r.kind)}</td>
                      <td>{r.itemName}<div className="print-muted">{r.itemId}</div></td>
                      <td className="print-right">{r.startQty}</td>
                      <td className="print-right">{r.procuredIn + r.transferIn}</td>
                      <td className="print-right">{r.usedOut}</td>
                      <td className="print-right">{r.disposedOut}</td>
                      <td className="print-right">{r.endQty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="print-grid-2">
              <div className="print-section">
                <div className="print-section-title">Utilised</div>
                <table className="print-table">
                  <thead><tr><th>Item</th><th>Incident</th><th>Holder</th><th className="print-right">Qty</th><th>When</th></tr></thead>
                  <tbody>
                    {historyUsage.map((u, idx) => (
                      <tr key={`puse-${idx}`}>
                        <td>{u.itemId}</td>
                        <td>{u.incidentId ?? '—'}</td>
                        <td>{u.holder}</td>
                        <td className="print-right">{u.quantity}</td>
                        <td>{new Date(u.at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="print-section">
                <div className="print-section-title">Disposed</div>
                <table className="print-table">
                  <thead><tr><th>Item</th><th>Holder</th><th>Reason/Notes</th><th className="print-right">Qty</th><th>When</th></tr></thead>
                  <tbody>
                    {historyDisposed.map((d, idx) => (
                      <tr key={`pdis-${idx}`}>
                        <td>{d.itemId}</td>
                        <td>{d.holder}</td>
                        <td>{d.notes ?? '—'}</td>
                        <td className="print-right">{d.quantity}</td>
                        <td>{new Date(d.at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
        <div className="print-footer">
          <span>{reportNameLabel} | Generated {generatedAtLabel}</span>
          <span>Page <span className="print-page" /></span>
        </div>
      </div>
    </div>
  );
}

