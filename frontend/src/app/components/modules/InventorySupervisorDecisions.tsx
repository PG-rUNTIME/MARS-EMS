import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { listTransferRequests, type TransferRequestOut } from '@/app/services/inventory';
import { useRole } from '@/app/contexts/RoleContext';

type StatusFilter = 'all' | 'approved' | 'rejected';

function statusBadge(status: string) {
  if (status === 'approved') return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Approved</Badge>;
  return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Rejected</Badge>;
}

function didCurrentSupervisorDecide(row: TransferRequestOut, userId?: string, userName?: string, email?: string) {
  const approver = (row.approvedBy || '').trim().toLowerCase();
  if (!approver) return false;
  const candidates = [userId, userName, email]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.trim().toLowerCase());
  return candidates.includes(approver);
}

export function InventorySupervisorDecisions() {
  const { currentUser } = useRole();
  const [rows, setRows] = useState<TransferRequestOut[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [requester, setRequester] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTransferRequests('all');
      setRows(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load supervisor decisions');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const myDecisions = useMemo(() => {
    const mine = rows.filter((r) => {
      if (r.status !== 'approved' && r.status !== 'rejected') return false;
      if (r.sourceType === 'procurement' && r.destinationType === 'warehouse') return false;
      return didCurrentSupervisorDecide(r, currentUser?.id, currentUser?.name, currentUser?.email);
    });

    return mine.filter((r) => {
      if (status !== 'all' && r.status !== status) return false;
      if (requester !== 'all' && (r.requestedBy || 'Unknown') !== requester) return false;
      return true;
    });
  }, [rows, currentUser?.id, currentUser?.name, currentUser?.email, status, requester]);

  const requesterOptions = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      if (
        (r.status === 'approved' || r.status === 'rejected') &&
        !(r.sourceType === 'procurement' && r.destinationType === 'warehouse') &&
        didCurrentSupervisorDecide(r, currentUser?.id, currentUser?.name, currentUser?.email)
      ) {
        set.add(r.requestedBy || 'Unknown');
      }
    });
    return ['all', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [rows, currentUser?.id, currentUser?.name, currentUser?.email]);

  const summary = useMemo(
    () => ({
      total: myDecisions.length,
      approved: myDecisions.filter((r) => r.status === 'approved').length,
      rejected: myDecisions.filter((r) => r.status === 'rejected').length,
    }),
    [myDecisions],
  );

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Approval Decisions</h1>
          <p className="text-gray-600 mt-1">Requests you have approved or rejected</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => void load()} disabled={isLoading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{summary.total}</div>
            <p className="text-xs text-gray-500">Total decisions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-700">{summary.approved}</div>
            <p className="text-xs text-gray-500">Approved</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-700">{summary.rejected}</div>
            <p className="text-xs text-gray-500">Rejected</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <CardTitle>Decision History</CardTitle>
              <CardDescription>Filter by outcome and requester</CardDescription>
              {error ? <CardDescription className="text-red-600 mt-1">{error}</CardDescription> : null}
            </div>
            <div className="flex gap-2">
              <div className="w-44">
                <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-56">
                <Select value={requester} onValueChange={setRequester}>
                  <SelectTrigger><SelectValue placeholder="Requester" /></SelectTrigger>
                  <SelectContent>
                    {requesterOptions.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r === 'all' ? 'All requesters' : r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Decided At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500 py-10">Loading...</TableCell>
                  </TableRow>
                ) : myDecisions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500 py-10">No matching decisions found.</TableCell>
                  </TableRow>
                ) : (
                  myDecisions.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="font-medium">{r.itemId}</div>
                        <div className="text-xs text-gray-500">{r.expiryDate}</div>
                      </TableCell>
                      <TableCell className="font-semibold">{r.quantity}</TableCell>
                      <TableCell className="capitalize">{r.sourceType}{r.sourceId ? ` (${r.sourceId})` : ''}</TableCell>
                      <TableCell className="capitalize">{r.destinationType} ({r.destinationId})</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                      <TableCell>{r.requestedBy || 'Unknown'}</TableCell>
                      <TableCell>{r.decidedAt ? new Date(r.decidedAt).toLocaleString() : '—'}</TableCell>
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
