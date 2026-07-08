import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Filter, Calendar, X, Loader2, Eye, Send, RefreshCw,
  FileText, Clock, CheckCircle2, AlertCircle, XCircle, Plus,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Claim } from '../../types';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';
import ClaimDetailModal from './ClaimDetailModal';
import Nh263SubmitModal from './Nh263SubmitModal';

interface ClaimsListProps {
  onManualIntake?: () => void;
}

const STATUS_OPTIONS = ['All', 'Pending', 'Submitted', 'Verified', 'Settled', 'Cancelled', 'Rejected', 'Reversed'];

function statusStyle(status: string) {
  switch (status) {
    case 'Verified':
    case 'Settled':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'Submitted':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'Rejected':
    case 'Reversed':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'Cancelled':
      return 'bg-gray-100 text-gray-600 border-gray-200';
    case 'Pending':
    default:
      return 'bg-orange-100 text-orange-700 border-orange-200';
  }
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'Verified' || status === 'Settled') return <CheckCircle2 className="w-3 h-3" />;
  if (status === 'Rejected' || status === 'Cancelled') return <XCircle className="w-3 h-3" />;
  if (status === 'Submitted') return <Send className="w-3 h-3" />;
  return <Clock className="w-3 h-3" />;
}

export default function ClaimsList({ onManualIntake }: ClaimsListProps) {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [detailClaimId, setDetailClaimId] = useState<string | null>(null);
  const [nh263Claim, setNh263Claim] = useState<Claim | null>(null);

  const fetchClaims = async () => {
    try {
      const data = await api.getClaims();
      setClaims(data);
    } catch {
      toast.error('Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
    const interval = setInterval(fetchClaims, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredClaims = useMemo(() => {
    return claims.filter((claim) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (claim.patientName || '').toLowerCase().includes(q) ||
        (claim.claimNumber || '').toLowerCase().includes(q) ||
        (claim.incidentId || '').toLowerCase().includes(q) ||
        (claim.callSheetNumber || '').toLowerCase().includes(q) ||
        (claim.medicalAidNumber || '').toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'All' || claim.status === statusFilter;

      const claimDate = claim.updatedAt || claim.createdAt || claim.treatmentDate;
      const d = claimDate ? new Date(claimDate) : null;
      const matchesStart = !startDate || (d && d >= new Date(startDate));
      const matchesEnd = !endDate || (d && d <= new Date(endDate + 'T23:59:59'));

      return matchesSearch && matchesStatus && matchesStart && matchesEnd;
    });
  }, [claims, searchQuery, statusFilter, startDate, endDate]);

  const stats = useMemo(() => ({
    total: claims.length,
    pending: claims.filter((c) => c.status === 'Pending').length,
    submitted: claims.filter((c) => c.status === 'Submitted').length,
    verified: claims.filter((c) => ['Verified', 'Settled'].includes(c.status)).length,
    cancelled: claims.filter((c) => c.status === 'Cancelled').length,
  }), [claims]);

  const handleNh263Success = async () => {
    await fetchClaims();
    setNh263Claim(null);
  };

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Total', value: stats.total, color: 'text-gray-900' },
          { label: 'Pending', value: stats.pending, color: 'text-orange-600' },
          { label: 'Submitted', value: stats.submitted, color: 'text-blue-600' },
          { label: 'Verified', value: stats.verified, color: 'text-green-600' },
          { label: 'Cancelled', value: stats.cancelled, color: 'text-gray-500' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{s.label}</p>
            <p className={cn('text-2xl font-black mt-1', s.color)}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search ticket, patient, membership..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-mars-accent/30 outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => { setLoading(true); fetchClaims(); }}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            {onManualIntake && (
              <button
                onClick={onManualIntake}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-bold hover:bg-black"
              >
                <Plus className="w-4 h-4" />
                Manual intake
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-sm font-medium outline-none cursor-pointer"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All statuses' : s}</option>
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100">
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Ticket</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Patient</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Medical aid</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Status</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Amount</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Distance</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Updated</th>
                <th className="px-5 py-3 text-xs font-bold text-gray-500 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-mars-accent" />
                  </td>
                </tr>
              ) : filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center text-gray-400">
                    <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="font-medium">No claims found</p>
                    <p className="text-sm mt-1">Claims appear here when dispatch webhooks are received.</p>
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-gray-900">{claim.incidentId || claim.callSheetNumber || '—'}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{claim.id}</p>
                      {claim.patientNumber && claim.patientNumber > 1 && (
                        <p className="text-[10px] text-gray-500">Patient #{claim.patientNumber}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-900">{claim.patientName || '—'}</p>
                      <p className="text-xs text-gray-500 truncate max-w-[140px]">{claim.location || ''}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-800">{claim.medicalAidNumber || '—'}</p>
                      <p className="text-xs text-gray-500">{claim.callerInfo || ''}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border',
                        statusStyle(claim.status)
                      )}>
                        <StatusIcon status={claim.status} />
                        {claim.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-gray-900">
                      ${(claim.totalAmount ?? 0).toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {claim.distanceKm != null ? `${claim.distanceKm} km` : '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500">
                      {(claim.updatedAt || claim.createdAt || '').split('T')[0] || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setDetailClaimId(claim.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                        <button
                          onClick={() => setNh263Claim(claim)}
                          disabled={claim.status === 'Cancelled'}
                          className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg',
                            claim.status === 'Cancelled'
                              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'bg-mars-accent text-white hover:bg-mars-accent-hover shadow-sm'
                          )}
                        >
                          <Send className="w-3.5 h-3.5" />
                          NH263
                        </button>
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
        <ClaimDetailModal
          claimId={detailClaimId}
          onClose={() => setDetailClaimId(null)}
          onSubmitNh263={(claim) => {
            setDetailClaimId(null);
            setNh263Claim(claim);
          }}
        />
      )}

      {nh263Claim && (
        <Nh263SubmitModal
          claim={nh263Claim}
          onClose={() => setNh263Claim(null)}
          onSuccess={handleNh263Success}
        />
      )}
    </div>
  );
}
