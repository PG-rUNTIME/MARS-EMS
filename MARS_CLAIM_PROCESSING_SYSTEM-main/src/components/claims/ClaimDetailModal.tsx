import React, { useEffect, useState } from 'react';
import { X, Loader2, Send, MapPin, User, CreditCard, History, Truck } from 'lucide-react';
import { api } from '../../lib/api';
import { Claim, ClaimWithDispatcher } from '../../types';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

interface ClaimDetailModalProps {
  claimId: string;
  onClose: () => void;
  onSubmitNh263: (claim: Claim) => void;
}

function statusStyle(status: string) {
  if (status === 'Verified' || status === 'Settled') return 'bg-green-100 text-green-700';
  if (status === 'Cancelled') return 'bg-gray-100 text-gray-600';
  if (status === 'Submitted') return 'bg-blue-100 text-blue-700';
  if (status === 'Rejected') return 'bg-red-100 text-red-700';
  return 'bg-orange-100 text-orange-700';
}

export default function ClaimDetailModal({ claimId, onClose, onSubmitNh263 }: ClaimDetailModalProps) {
  const [detail, setDetail] = useState<ClaimWithDispatcher | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getDispatcherClaimDetail(claimId);
        setDetail(data);
      } catch {
        toast.error('Failed to load claim details');
        onClose();
      } finally {
        setLoading(false);
      }
    })();
  }, [claimId, onClose]);

  const d = detail?.dispatcher;
  const billables = d?.billables as Record<string, unknown> | undefined;
  const service = d?.service as Record<string, unknown> | undefined;
  const distance = service?.distance as Record<string, unknown> | undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-gray-900">Claim details</h3>
            <p className="text-sm text-gray-500 mt-0.5">
              Ticket {detail?.incidentId || '—'} · {detail?.patientName || 'Unknown patient'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-mars-accent" />
            </div>
          ) : detail ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <span className={cn('px-3 py-1 rounded-full text-xs font-bold', statusStyle(detail.status))}>
                  {detail.status}
                </span>
                {d?.outcome && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">
                    Dispatch: {String(d.outcome)}
                  </span>
                )}
                {d?.latestEventType && (
                  <span className="text-xs text-gray-500">Last event: {d.latestEventType}</span>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <InfoCard icon={User} label="Patient" value={detail.patientName || '—'} sub={detail.location} />
                <InfoCard
                  icon={CreditCard}
                  label="Medical aid"
                  value={detail.medicalAidNumber || '—'}
                  sub={detail.callerInfo}
                />
                <InfoCard
                  icon={Truck}
                  label="Ticket / call sheet"
                  value={detail.incidentId || detail.callSheetNumber || '—'}
                  sub={detail.treatmentDate?.split('T')[0]}
                />
                <InfoCard
                  icon={MapPin}
                  label="Billing"
                  value={`$${(detail.totalAmount ?? 0).toFixed(2)}`}
                  sub={detail.distanceKm != null ? `${detail.distanceKm} km` : undefined}
                />
              </div>

              {billables && (
                <section>
                  <h4 className="text-sm font-bold text-gray-900 mb-2">Billables (dispatch)</h4>
                  <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-2 border border-gray-100">
                    {Array.isArray(billables.interventions) && (billables.interventions as string[]).length > 0 && (
                      <p><span className="font-bold text-gray-500">Procedures:</span> {(billables.interventions as string[]).join(', ')}</p>
                    )}
                    {billables.medications && (
                      <p><span className="font-bold text-gray-500">Medications:</span> {String(billables.medications)}</p>
                    )}
                    {distance?.manualReviewRequired === true && (
                      <p className="text-amber-700 font-medium">⚠ Manual review required for distance pricing</p>
                    )}
                  </div>
                </section>
              )}

              {d?.events && d.events.length > 0 && (
                <section>
                  <h4 className="text-sm font-bold text-gray-900 mb-2">Webhook events</h4>
                  <ul className="space-y-2">
                    {d.events.map((ev) => (
                      <li key={ev.eventId} className="text-xs bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 flex justify-between">
                        <span className="font-mono">{ev.eventType}</span>
                        <span className="text-gray-400">{new Date(ev.processedAt).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {detail.history && detail.history.length > 0 && (
                <section>
                  <h4 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <History className="w-4 h-4" /> History
                  </h4>
                  <ul className="space-y-2 max-h-48 overflow-y-auto">
                    {[...detail.history].reverse().map((log, idx) => (
                      <li key={idx} className="text-xs border-l-2 border-mars-accent/30 pl-3 py-1">
                        <span className="font-bold">{log.action}</span>
                        <span className="text-gray-400 ml-2">
                          {new Date((log as { timestamp?: string; time?: string }).timestamp || (log as { time?: string }).time || '').toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : null}
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-gray-700 border border-gray-200 rounded-xl hover:bg-white">
            Close
          </button>
          {detail && detail.status !== 'Cancelled' && (
            <button
              onClick={() => onSubmitNh263(detail)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-mars-accent text-white text-sm font-bold rounded-xl hover:bg-mars-accent-hover"
            >
              <Send className="w-4 h-4" />
              Submit to NH263
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string | null;
}) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
      <div className="flex items-center gap-2 text-gray-500 mb-1">
        <Icon className="w-4 h-4" />
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5 truncate">{sub}</p>}
    </div>
  );
}
