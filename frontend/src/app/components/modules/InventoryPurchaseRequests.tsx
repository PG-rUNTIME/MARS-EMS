import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { approveTransferRequest, listTransferRequests, rejectTransferRequest, type TransferRequestOut } from '@/app/services/inventory';
import { useRole } from '@/app/contexts/RoleContext';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

function statusBadge(status: string) {
  if (status === 'approved') return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Approved</Badge>;
  if (status === 'rejected') return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Rejected</Badge>;
  return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Pending</Badge>;
}

export function InventoryPurchaseRequests() {
  const { currentUser } = useRole();
  const [rows, setRows] = useState<TransferRequestOut[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canDecide = currentUser?.role === 'inventory_supervisor' || currentUser?.role === 'admin' || currentUser?.role === 'platform_admin';

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTransferRequests('all');
      const purchaseRows = data.filter((r) => r.sourceType === 'procurement' && r.destinationType === 'warehouse');
      setRows(purchaseRows);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load purchase requests');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filteredRows = useMemo(() => {
    const statusRank = (s: string) => (s === 'pending' ? 0 : s === 'approved' ? 1 : s === 'rejected' ? 2 : 3);
    return rows
      .filter((r) => (status === 'all' ? true : r.status === status))
      .sort((a, b) => {
        const byStatus = statusRank(a.status) - statusRank(b.status);
        if (byStatus !== 0) return byStatus;
        return new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime();
      });
  }, [rows, status]);

  const summary = useMemo(
    () => ({
      total: filteredRows.length,
      pending: filteredRows.filter((r) => r.status === 'pending').length,
      approved: filteredRows.filter((r) => r.status === 'approved').length,
      rejected: filteredRows.filter((r) => r.status === 'rejected').length,
    }),
    [filteredRows],
  );

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Purchase Requests</h1>
          <p className="text-gray-600 mt-1">Procurement requests sent for inventory approval</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => void load()} disabled={isLoading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{summary.total}</div><p className="text-xs text-gray-500">Total</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-amber-700">{summary.pending}</div><p className="text-xs text-gray-500">Pending</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-green-700">{summary.approved}</div><p className="text-xs text-gray-500">Approved</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-red-700">{summary.rejected}</div><p className="text-xs text-gray-500">Rejected</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Requests</CardTitle>
              <CardDescription>Only procurement-to-warehouse requests are shown</CardDescription>
              {error ? <CardDescription className="text-red-600 mt-1">{error}</CardDescription> : null}
            </div>
            <div className="w-44">
              <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Item</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Raised By</TableHead>
                  <TableHead>Requested At</TableHead>
                  <TableHead>Decided At</TableHead>
                  {canDecide ? <TableHead className="text-right">Actions</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={canDecide ? 7 : 6} className="text-center text-gray-500 py-10">Loading...</TableCell></TableRow>
                ) : filteredRows.length === 0 ? (
                  <TableRow><TableCell colSpan={canDecide ? 7 : 6} className="text-center text-gray-500 py-10">No purchase requests found.</TableCell></TableRow>
                ) : (
                  filteredRows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="font-medium">{r.itemId}</div>
                        <div className="text-xs text-gray-500">{r.expiryDate}</div>
                      </TableCell>
                      <TableCell className="font-semibold">{r.quantity}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                      <TableCell>{r.requestedBy || '—'}</TableCell>
                      <TableCell>{new Date(r.requestedAt).toLocaleString()}</TableCell>
                      <TableCell>{r.decidedAt ? new Date(r.decidedAt).toLocaleString() : '—'}</TableCell>
                      {canDecide ? (
                        <TableCell className="text-right">
                          {r.status === 'pending' ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                className="gap-2"
                                disabled={actioningId === r.id}
                                onClick={async () => {
                                  try {
                                    setActioningId(r.id);
                                    setError(null);
                                    await approveTransferRequest(r.id);
                                    await load();
                                  } catch (e) {
                                    setError(e instanceof Error ? e.message : 'Failed to approve purchase request');
                                  } finally {
                                    setActioningId(null);
                                  }
                                }}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-2"
                                disabled={actioningId === r.id}
                                onClick={async () => {
                                  try {
                                    setActioningId(r.id);
                                    setError(null);
                                    await rejectTransferRequest(r.id);
                                    await load();
                                  } catch (e) {
                                    setError(e instanceof Error ? e.message : 'Failed to reject purchase request');
                                  } finally {
                                    setActioningId(null);
                                  }
                                }}
                              >
                                <XCircle className="h-4 w-4" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-500">—</span>
                          )}
                        </TableCell>
                      ) : null}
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
