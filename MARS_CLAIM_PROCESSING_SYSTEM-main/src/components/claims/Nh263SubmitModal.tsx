import React, { useState } from 'react';
import { X, Loader2, Send, CheckCircle2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../../lib/api';
import { Claim } from '../../types';
import { buildNh263ClaimPayload } from '../../lib/nh263Payload';
import { toast } from 'sonner';

interface Nh263SubmitModalProps {
  claim: Claim;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 'form' | 'submitting' | 'result';

export default function Nh263SubmitModal({ claim, onClose, onSuccess }: Nh263SubmitModalProps) {
  const [step, setStep] = useState<Step>('form');
  const [memberNumber, setMemberNumber] = useState(claim.medicalAidNumber || '');
  const [memberSuffix, setMemberSuffix] = useState(claim.medicalAidSuffix || '01');
  const [fundCode, setFundCode] = useState(claim.callerInfo?.slice(0, 8).toUpperCase() || '');
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showMember, setShowMember] = useState(true);
  const [showClaim, setShowClaim] = useState(true);
  const [showPayload, setShowPayload] = useState(false);

  const handleSubmit = async () => {
    if (!memberNumber.trim()) {
      toast.error('Membership number is required');
      return;
    }
    setStep('submitting');
    setError(null);
    try {
      const claimPayload = buildNh263ClaimPayload(claim);
      const response = await api.nh263SubmitWithLookup({
        memberNumber: memberNumber.trim(),
        memberSuffix: memberSuffix.trim() || '01',
        fundCode: fundCode.trim() || undefined,
        claim: claimPayload,
      });
      setResult(response as unknown as Record<string, unknown>);
      setStep('result');

      const currentUser = api.getCurrentUser();
      const nh263Claim = response.claim as Record<string, unknown>;
      const accepted =
        nh263Claim?.responseCode === 'A' ||
        nh263Claim?.status === 'ACCEPTED' ||
        (typeof nh263Claim?.message === 'string' && nh263Claim.message.toLowerCase().includes('accept'));

      await api.updateClaim(claim.id, {
        status: accepted ? 'Verified' : 'Submitted',
        medicalAidNumber: memberNumber.trim(),
        medicalAidSuffix: memberSuffix.trim(),
        history: [
          ...(claim.history || []),
          {
            action: accepted ? 'NH263 claim accepted' : 'Submitted to NH263',
            timestamp: new Date().toISOString(),
            userId: currentUser?.id || 'system',
            userEmail: currentUser?.email || '',
            userName: currentUser?.displayName || 'Officer',
            changes: [{ field: 'nh263Response', oldValue: null, newValue: nh263Claim }],
          },
        ],
      });
      toast.success(accepted ? 'NH263 accepted the claim' : 'Claim submitted to NH263 — review response');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'NH263 submission failed';
      setError(msg);
      setStep('result');
      toast.error('NH263 submission failed');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h3 className="text-xl font-black text-gray-900">Submit to NH263</h3>
            <p className="text-sm text-gray-500">
              {claim.patientName} · Ticket {claim.incidentId || claim.id}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'form' && (
            <>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="Member number" value={memberNumber} onChange={setMemberNumber} />
                <Field label="Suffix" value={memberSuffix} onChange={setMemberSuffix} />
                <Field label="Fund code" value={fundCode} onChange={setFundCode} placeholder="Optional" />
              </div>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-sm">
                <p className="font-bold text-gray-700 mb-2">Claim summary</p>
                <ul className="text-gray-600 space-y-1 text-xs">
                  <li>Amount: ${(claim.totalAmount ?? 0).toFixed(2)}</li>
                  <li>Distance: {claim.distanceKm ?? 0} km</li>
                  <li>Procedures: {(claim.procedures || []).length}</li>
                </ul>
              </div>
              <p className="text-xs text-gray-500">
                Uses member lookup then claim process via Health263 Nexus API.
              </p>
            </>
          )}

          {step === 'submitting' && (
            <div className="py-16 text-center space-y-4">
              <Loader2 className="w-10 h-10 animate-spin mx-auto text-mars-accent" />
              <p className="font-bold text-gray-700">Submitting to NH263…</p>
              <p className="text-sm text-gray-500">Member lookup → merge → claim process</p>
            </div>
          )}

          {step === 'result' && (
            <div className="space-y-4">
              {error ? (
                <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-red-800">Submission failed</p>
                    <p className="text-sm text-red-700 mt-1 break-words">{error}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-100 rounded-xl">
                  <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                  <p className="font-bold text-green-800">Response received from NH263</p>
                </div>
              )}

              {result && (
                <>
                  <JsonPanel
                    title="Member lookup"
                    data={result.member}
                    open={showMember}
                    onToggle={() => setShowMember(!showMember)}
                  />
                  <JsonPanel
                    title="Claim process response"
                    data={result.claim}
                    open={showClaim}
                    onToggle={() => setShowClaim(!showClaim)}
                  />
                  <JsonPanel
                    title="Submitted payload"
                    data={result.submittedPayload}
                    open={showPayload}
                    onToggle={() => setShowPayload(!showPayload)}
                  />
                </>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-bold border border-gray-200 rounded-xl hover:bg-white">
            {step === 'result' && !error ? 'Done' : 'Cancel'}
          </button>
          {step === 'form' && (
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-mars-accent text-white text-sm font-bold rounded-xl hover:bg-mars-accent-hover"
            >
              <Send className="w-4 h-4" />
              Submit to NH263
            </button>
          )}
          {step === 'result' && !error && (
            <button
              onClick={() => { onSuccess(); onClose(); }}
              className="px-5 py-2.5 bg-gray-900 text-white text-sm font-bold rounded-xl"
            >
              Close & refresh
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-mars-accent/30"
      />
    </div>
  );
}

function JsonPanel({
  title,
  data,
  open,
  onToggle,
}: {
  title: string;
  data: unknown;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 text-sm font-bold text-gray-800"
      >
        {title}
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && (
        <pre className="p-4 text-[11px] overflow-x-auto max-h-48 bg-white text-gray-700 font-mono">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
