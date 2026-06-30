import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { approveTransferRequest, listTransferRequests, rejectTransferRequest, type TransferRequestOut } from '@/app/services/inventory';

export function InventoryApprovals() {
  const [rows, setRows] = useState<TransferRequestOut[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTransferRequests('pending');
      setRows(data.filter((r) => !(r.sourceType === 'procurement' && r.destinationType === 'warehouse')));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load transfer requests');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const count = useMemo(() => rows.length, [rows]);

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Approvals</h1>
          <p className="text-gray-600 mt-1">Approve or reject pending inventory movements</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => void load()} disabled={isLoading}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Requests</CardTitle>
          <CardDescription>{count} request(s) awaiting approval</CardDescription>
          {error && <CardDescription className="text-red-600">{error}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Item</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-10">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-10">
                      No pending requests.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="font-medium text-gray-900">{r.itemId}</div>
                        <div className="text-xs text-gray-500">{r.id}</div>
                      </TableCell>
                      <TableCell>{r.expiryDate}</TableCell>
                      <TableCell className="text-right font-semibold">{r.quantity}</TableCell>
                      <TableCell className="capitalize">
                        {r.sourceType}{r.sourceId ? ` (${r.sourceId})` : ''}
                      </TableCell>
                      <TableCell className="capitalize">
                        {r.destinationType} ({r.destinationId})
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            className="gap-2"
                            onClick={async () => {
                              await approveTransferRequest(r.id);
                              await load();
                            }}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-2"
                            onClick={async () => {
                              await rejectTransferRequest(r.id);
                              await load();
                            }}
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </Button>
                        </div>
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

