import { useEffect, useMemo, useState } from 'react';
import {
  Search, Filter, Calendar, X, Loader2, Eye, Send, RefreshCw,
  FileText, Clock, CheckCircle2, AlertCircle, XCircle, Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/app/components/ui/button';
import { cn } from '@/app/components/ui/utils';
import {
  getClaims,
  onClaimsChange,
  type Claim,
  type ClaimStatus,
} from '@/app/services/claims';
import { ClaimDetailDialog } from './ClaimDetailDialog';
import { Nh263SubmitDialog } from './Nh263SubmitDialog';
import { claimStatusStyle, formatClaimStatus, formatProvider, getClaimAmount, getClaimDate } from './claimsUtils';

const STATUS_OPTIONS: Array<'All' | ClaimStatus> = [
  'All', 'draft', 'pending', 'submitted', 'approved', 'paid', 'disputed', 'rejected', 'cancelled',
];

interface ClaimsProcessingListProps {
  onManualIntake?: () => void;
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'approved' || status === 'paid') return <CheckCircle2 className="w-3 h-3" />;
  if (status === 'rejected' || status === 'cancelled') return <XCircle className="w-3 h-3" />;
  if (status === 'submitted') return <Send className="w-3 h-3" />;
  return <Clock className="w-3 h-3" />;
}

export function ClaimsProcessingList({ onManualIntake }: ClaimsProcessingListProps) {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ClaimStatus>('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [detailClaimId, setDetailClaimId] = useState<string | null>(null);
  const [nh263Claim, setNh263Claim] = useState<Claim | null>(null);

  const fetchClaims = async () => {
    try {
      const data = await getClaims();
      setClaims(data);
    } catch {
      toast.error('Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
    const unsubscribe = onClaimsChange(fetchClaims);
    const interval = setInterval(fetchClaims, 30000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const filteredClaims = useMemo(() => {
    return claims.filter((claim) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (claim.patientName || '').toLowerCase().includes(q) ||
        claim.id.toLowerCase().includes(q) ||
        (claim.incidentId || '').toLowerCase().includes(q) ||
        (claim.membershipNumber || '').toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'All' || claim.status === statusFilter;

      const claimDate = claim.updatedAt || claim.createdAt || claim.submittedDate;
      const d = claimDate ? new Date(claimDate) : null;
      const matchesStart = !startDate || (d && d >= new Date(startDate));
      const matchesEnd = !endDate || (d && d <= new Date(endDate + 'T23:59:59'));

      return matchesSearch && matchesStatus && matchesStart && matchesEnd;
    });
  }, [claims, searchQuery, statusFilter, startDate, endDate]);

  const stats = useMemo(() => ({
    total: claims.length,
    pending: claims.filter((c) => c.status === 'pending' || c.status === 'draft').length,
    submitted: claims.filter((c) => c.status === 'submitted').length,
    approved: claims.filter((c) => ['approved', 'paid'].includes(c.status)).length,
    rejected: claims.filter((c) => c.status === 'rejected' || c.status === 'cancelled').length,
  }), [claims]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total', value: stats.total, color: 'text-gray-900' },
          { label: 'Pending', value: stats.pending, color: 'text-orange-600' },
          { label: 'Submitted', value: stats.submitted, color: 'text-blue-600' },
          { label: 'Approved', value: stats.approved, color: 'text-green-600' },
          { label: 'Rejected', value: stats.rejected, color: 'text-red-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{s.label}</p>
            <p className={cn('text-2xl font-black mt-1', s.color)}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search ticket, patient, membership..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-600/30 outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => { setLoading(true); fetchClaims(); }}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
            {onManualIntake && (
              <Button onClick={onManualIntake} className="gap-2 bg-gray-900 hover:bg-black">
                <Plus className="w-4 h-4" />
                New claim
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | ClaimStatus)}
              className="bg-transparent text-sm font-medium outline-none cursor-pointer"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All statuses' : formatClaimStatus(s)}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
            <Calendar className="w-4 h-4 text-gray-400" />
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="text-sm bg-transparent outline-none" />
            <span className="text-gray-300">–</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="text-sm bg-transparent outline-none" />
            {(startDate || endDate) && (
              <button onClick={() => { setStartDate(''); setEndDate(''); }} className="p-1 hover:bg-gray-200 rounded">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="text-sm text-gray-500 ml-auto">{filteredClaims.length} claim(s)</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100">
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Ticket</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Patient</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Provider</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Status</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Amount</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Updated</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-red-600" />
                  </td>
                </tr>
              ) : filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-gray-400">
                    <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="font-medium">No claims found</p>
                    <p className="text-sm mt-1">Claims appear here when created from incidents or manual intake.</p>
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-gray-900">{claim.incidentId || '—'}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{claim.id}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-900">{claim.patientName || '—'}</p>
                      <p className="text-xs text-gray-500">{claim.membershipNumber || ''}</p>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-800">{formatProvider(claim.provider)}</td>
                    <td className="px-5 py-4">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border',
                        claimStatusStyle(claim.status)
                      )}>
                        <StatusIcon status={claim.status} />
                        {formatClaimStatus(claim.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-gray-900">
                      ${getClaimAmount(claim).toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500">{getClaimDate(claim)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDetailClaimId(claim.id)}
                          className="gap-1.5 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setNh263Claim(claim)}
                          disabled={claim.status === 'cancelled' || claim.provider !== 'health263'}
                          className="gap-1.5 text-xs bg-red-600 hover:bg-red-700"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Submit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detailClaimId && (
        <ClaimDetailDialog
          claimId={detailClaimId}
          onClose={() => setDetailClaimId(null)}
          onSubmitHealth263={(claim) => {
            setDetailClaimId(null);
            setNh263Claim(claim);
          }}
          onUpdated={fetchClaims}
        />
      )}

      {nh263Claim && (
        <Nh263SubmitDialog
          claim={nh263Claim}
          onClose={() => setNh263Claim(null)}
          onSuccess={() => {
            setNh263Claim(null);
            fetchClaims();
          }}
        />
      )}
    </div>
  );
}
