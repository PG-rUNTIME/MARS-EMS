import { useState } from 'react';
import { X, Loader2, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { submitClaimToHealth263, checkClaimStatus, type Claim } from '@/app/services/claims';
import { formatProvider, getClaimAmount } from './claimsUtils';

interface Nh263SubmitDialogProps {
  claim: Claim;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 'confirm' | 'submitting' | 'result';

export function Nh263SubmitDialog({ claim, onClose, onSuccess }: Nh263SubmitDialogProps) {
  const [step, setStep] = useState<Step>('confirm');
  const [result, setResult] = useState<{ status?: string; message?: string; externalRef?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setStep('submitting');
    setError(null);
    try {
      const submitted = await submitClaimToHealth263(claim.id);
      if (!submitted) {
        throw new Error('Submission failed');
      }

      const statusCheck = await checkClaimStatus(claim.id);
      setResult({
        status: submitted.status,
        message: statusCheck?.message || 'Claim submitted to Health263',
        externalRef: submitted.externalRef || statusCheck?.externalRef,
      });
      setStep('result');
      toast.success('Claim submitted to Health263');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Health263 submission failed';
      setError(msg);
      setStep('result');
      toast.error('Health263 submission failed');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h3 className="text-xl font-black text-gray-900">Submit to Health263</h3>
            <p className="text-sm text-gray-500">
              {claim.patientName} · {claim.incidentId || claim.id}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {step === 'confirm' && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-gray-500">Membership number</Label>
                  <Input value={claim.membershipNumber || ''} readOnly className="mt-1 bg-gray-50" />
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Provider</Label>
                  <Input value={formatProvider(claim.provider)} readOnly className="mt-1 bg-gray-50" />
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-sm">
                <p className="font-bold text-gray-700 mb-2">Claim summary</p>
                <ul className="text-gray-600 space-y-1 text-xs">
                  <li>Amount: ${getClaimAmount(claim).toFixed(2)}</li>
                  <li>Patient: {claim.patientName || '—'}</li>
                  <li>Ticket: {claim.incidentId || '—'}</li>
                </ul>
              </div>
              <p className="text-xs text-gray-500">
                This will submit the claim through the MARS EMS Health263 integration.
              </p>
            </>
          )}

          {step === 'submitting' && (
            <div className="py-12 text-center space-y-4">
              <Loader2 className="w-10 h-10 animate-spin mx-auto text-red-600" />
              <p className="font-bold text-gray-700">Submitting to Health263…</p>
            </div>
          )}

          {step === 'result' && (
            <div className="py-6 text-center space-y-4">
              {error ? (
                <>
                  <AlertCircle className="w-12 h-12 mx-auto text-red-500" />
                  <p className="font-bold text-red-700">{error}</p>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-12 h-12 mx-auto text-green-600" />
                  <p className="font-bold text-gray-900">Submission complete</p>
                  {result?.externalRef && (
                    <p className="text-sm text-gray-600">Reference: {result.externalRef}</p>
                  )}
                  {result?.message && (
                    <p className="text-sm text-gray-500">{result.message}</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-gray-50 flex gap-2 justify-end">
          {step === 'confirm' && (
            <>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button className="bg-red-600 hover:bg-red-700 gap-2" onClick={handleSubmit}>
                <Send className="w-4 h-4" />
                Confirm submit
              </Button>
            </>
          )}
          {step === 'result' && (
            <Button
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (!error) onSuccess();
                else onClose();
              }}
            >
              Done
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
