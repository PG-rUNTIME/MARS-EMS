import { useEffect, useState } from 'react';
import { X, Loader2, Send, User, CreditCard, History, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { cn } from '@/app/components/ui/utils';
import {
  getClaimById,
  updateClaimStatus,
  type Claim,
  type ClaimStatus,
} from '@/app/services/claims';
import { claimStatusStyle, formatClaimStatus, formatProvider, getClaimAmount } from './claimsUtils';

interface ClaimDetailDialogProps {
  claimId: string;
  onClose: () => void;
  onSubmitHealth263: (claim: Claim) => void;
  onUpdated?: () => void;
}

function InfoCard({ icon: Icon, label, value, sub }: {
  icon: typeof User;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
      <div className="flex items-center gap-2 text-gray-500 mb-1">
        <Icon className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}

export function ClaimDetailDialog({ claimId, onClose, onSubmitHealth263, onUpdated }: ClaimDetailDialogProps) {
  const [claim, setClaim] = useState<Claim | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<ClaimStatus>('draft');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await getClaimById(claimId);
        if (!data) {
          toast.error('Claim not found');
          onClose();
          return;
        }
        setClaim(data);
        setStatus(data.status);
      } catch {
        toast.error('Failed to load claim details');
        onClose();
      } finally {
        setLoading(false);
      }
    })();
  }, [claimId, onClose]);

  const handleStatusSave = async () => {
    if (!claim) return;
    setSaving(true);
    try {
      const updated = await updateClaimStatus(claim.id, status);
      if (updated) {
        setClaim(updated);
        toast.success('Claim status updated');
        onUpdated?.();
      } else {
        toast.error('Failed to update claim status');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-gray-900">Claim details</h3>
            <p className="text-sm text-gray-500 mt-0.5">
              Ticket {claim?.incidentId || '—'} · {claim?.patientName || 'Unknown patient'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-red-600" />
            </div>
          ) : claim ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <span className={cn('px-3 py-1 rounded-full text-xs font-bold border', claimStatusStyle(claim.status))}>
                  {formatClaimStatus(claim.status)}
                </span>
                {claim.externalRef && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                    Ref: {claim.externalRef}
                  </span>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <InfoCard icon={User} label="Patient" value={claim.patientName || '—'} sub={claim.membershipNumber || undefined} />
                <InfoCard icon={CreditCard} label="Provider" value={formatProvider(claim.provider)} sub={claim.preauthCode ? `Preauth: ${claim.preauthCode}` : undefined} />
                <InfoCard icon={FileText} label="Claim ID" value={claim.id} sub={claim.submittedBy ? `Submitted by ${claim.submittedBy}` : undefined} />
                <InfoCard icon={CreditCard} label="Amount" value={`$${getClaimAmount(claim).toFixed(2)}`} sub={claim.currency} />
              </div>

              {claim.notes && (
                <section>
                  <Label className="text-xs text-gray-500 uppercase tracking-wider">Notes</Label>
                  <p className="text-sm bg-gray-50 p-3 rounded-lg mt-1">{claim.notes}</p>
                </section>
              )}

              {claim.auditLog && claim.auditLog.length > 0 && (
                <section>
                  <h4 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <History className="w-4 h-4" /> Audit trail
                  </h4>
                  <ul className="space-y-2 max-h-48 overflow-y-auto">
                    {[...claim.auditLog].reverse().map((log, idx) => (
                      <li key={idx} className="text-xs border-l-2 border-red-600/30 pl-3 py-1">
                        <span className="font-bold">{log.action}</span>
                        <span className="text-gray-400 ml-2">{log.time}</span>
                        {log.user && <span className="text-gray-500 ml-2">· {log.user}</span>}
                        {log.notes && <p className="text-gray-500 mt-0.5">{log.notes}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="pt-4 border-t space-y-3">
                <Label>Update status</Label>
                <Select value={status} onValueChange={(value: ClaimStatus) => setStatus(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="disputed">Disputed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Textarea value={claim.notes || ''} readOnly className="bg-gray-50" placeholder="Notes are read-only here" />
              </section>
            </>
          ) : null}
        </div>

        <div className="p-4 border-t bg-gray-50 flex flex-wrap gap-2 justify-end">
          <Button variant="outline" onClick={onClose}>Close</Button>
          {claim && (
            <>
              <Button variant="outline" onClick={handleStatusSave} disabled={saving || status === claim.status}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save status'}
              </Button>
              {claim.provider === 'health263' && claim.status !== 'cancelled' && (
                <Button className="bg-red-600 hover:bg-red-700 gap-2" onClick={() => onSubmitHealth263(claim)}>
                  <Send className="w-4 h-4" />
                  Submit to Health263
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
