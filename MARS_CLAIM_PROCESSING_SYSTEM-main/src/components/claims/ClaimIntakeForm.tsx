import React, { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Camera, Upload, Loader2, CheckCircle2, XCircle, Search, Calculator, AlertTriangle, X, PenTool, ShieldCheck, Database, MapPin, Package, ClipboardList } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SignatureCanvas from 'react-signature-canvas';
import { api } from '../../lib/api';
import { digitizeDocument } from '../../services/ocrService';
import { pullInternalData, InternalModuleData } from '../../services/internalModules';
import { markAsProcessed, markCallSheetAsProcessed } from '../../services/notificationService';
import { generateClaimNumber } from '../../lib/idGenerator';
import { Tariff } from '../../types';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

const claimSchema = z.object({
  callSheetNumber: z.string().min(1, 'Call sheet number is required'),
  medicalAidNumber: z.string().min(1, 'Medical aid number is required'),
  medicalAidSuffix: z.string().min(1, 'Suffix is required'),
  patientName: z.string().min(1, 'Patient name is required'),
  treatmentDate: z.string().min(1, 'Treatment date is required'),
  diagnosticCodes: z.string().min(1, 'At least one diagnostic code is required'),
  distanceKm: z.number().min(0, 'Distance must be positive'),
});

type ClaimFormData = z.infer<typeof claimSchema>;

interface ClaimIntakeFormProps {
  prefillCallSheet?: string | null;
  notificationId?: string | null;
  onPrefillHandled?: () => void;
}

export default function ClaimIntakeForm({ prefillCallSheet, notificationId, onPrefillHandled }: ClaimIntakeFormProps) {
  const [isDigitizing, setIsDigitizing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStamping, setIsStamping] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const [signature, setSignature] = useState<string | null>(null);
  const [verifiedMember, setVerifiedMember] = useState<any | null>(null);
  const sigCanvas = useRef<SignatureCanvas>(null);
  const [calculatedAmount, setCalculatedAmount] = useState<number | null>(null);
  const [internalData, setInternalData] = useState<InternalModuleData | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingData, setPendingData] = useState<ClaimFormData | null>(null);
  const [stampSettings, setStampSettings] = useState<{ text: string; color: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ClaimFormData>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      distanceKm: 0,
    }
  });

  const medAid = watch('medicalAidNumber');
  const suffix = watch('medicalAidSuffix');
  const patientName = watch('patientName');

  // Auto-trigger verification when fields are filled
  useEffect(() => {
    const timer = setTimeout(() => {
      if (medAid && suffix && patientName && verificationStatus === 'idle') {
        handleVerify();
      }
    }, 1000); // 1 second debounce

    return () => clearTimeout(timer);
  }, [medAid, suffix, patientName]);

  // Reset verification status if fields change after success/fail
  useEffect(() => {
    if (verificationStatus !== 'idle') {
      setVerificationStatus('idle');
      setVerifiedMember(null);
    }
  }, [medAid, suffix, patientName]);

  useEffect(() => {
    const currentUser = api.getCurrentUser();
    if (currentUser?.signature) {
      setSignature(currentUser.signature);
    }
    
    api.getSettings().then(settings => {
      if (settings?.stamp) {
        setStampSettings(settings.stamp);
      }
    });
  }, []);

  useEffect(() => {
    if (prefillCallSheet) {
      setValue('callSheetNumber', prefillCallSheet);
      handlePullData(prefillCallSheet);
      onPrefillHandled?.();
    }
  }, [prefillCallSheet]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsDigitizing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const data = await digitizeDocument(base64);
        
        if (data.patientName) setValue('patientName', data.patientName);
        if (data.medicalAidNumber) setValue('medicalAidNumber', data.medicalAidNumber);
        if (data.medicalAidSuffix) setValue('medicalAidSuffix', data.medicalAidSuffix);
        if (data.callSheetNumber) setValue('callSheetNumber', data.callSheetNumber);
        if (data.treatmentDate) setValue('treatmentDate', data.treatmentDate.split('T')[0]);
        if (data.diagnosticCodes) setValue('diagnosticCodes', data.diagnosticCodes.join(', '));
        if (data.distanceKm) setValue('distanceKm', data.distanceKm);
        
        toast.success('Document digitized successfully');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Failed to digitize document');
      console.error(error);
    } finally {
      setIsDigitizing(false);
    }
  };

  const handleVerify = async () => {
    const medAid = watch('medicalAidNumber');
    const suffix = watch('medicalAidSuffix');
    const patientName = watch('patientName');
    
    if (!medAid || !suffix || !patientName) {
      toast.error('Medical aid number, suffix, and patient name are required for health263 verification');
      return;
    }

    setIsVerifying(true);
    try {
      const result = await api.verifyMember(medAid, suffix, patientName);
      if (result.active) {
        setVerificationStatus('success');
        setVerifiedMember(result.member);
        toast.success('Member verified successfully via Health263');
      } else {
        setVerificationStatus('failed');
        setVerifiedMember(null);
        toast.error('Member verification failed (Health263)');
      }
    } catch (error) {
      toast.error('Verification error');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCalculate = async () => {
    const codes = watch('diagnosticCodes').split(',').map(c => c.trim()).filter(Boolean);
    const distance = watch('distanceKm');
    
    if (codes.length === 0) {
      toast.error('At least one diagnostic code is required for calculation');
      return;
    }

    try {
      const tariffs = (await Promise.all(codes.map(code => api.getTariff(code.toUpperCase())))).filter((t): t is Tariff => !!t);
      
      if (tariffs.length > 0) {
        // Calculate based on actual tariff rates from DB
        // Rule: Base Rate of the most expensive tariff + (Distance * PerKmRate of the most expensive tariff)
        const primaryTariff = [...tariffs].sort((a, b) => b.baseRate - a.baseRate)[0];
        const amount = primaryTariff.baseRate + (distance * primaryTariff.perKmRate);
        
        setCalculatedAmount(amount);
        
        if (tariffs.length < codes.length) {
          toast.warning(`Some tariffs were not found. Calculated based on ${tariffs.length} codes.`);
        } else {
          toast.success(`Calculated Amount: $${amount.toFixed(2)}`);
        }
      } else {
        toast.error('No valid tariffs found for the provided codes');
      }
    } catch (error) {
      toast.error('Error calculating claim amount');
    }
  };

  const onSubmit = (data: ClaimFormData) => {
    if (verificationStatus !== 'success') {
      toast.error('Please verify member eligibility first');
      return;
    }
    if (calculatedAmount === null) {
      toast.error('Please calculate the claim amount first');
      return;
    }
    
    setPendingData(data);
    setShowConfirmation(true);
  };

  const handlePullData = async (overrideId?: string) => {
    const id = overrideId || watch('callSheetNumber');
    if (!id) {
      toast.error('Please enter a Call Sheet Number or Incident ID first');
      return;
    }

    setIsPulling(true);
    try {
      const data = await pullInternalData(id);
      if (data) {
        setInternalData(data);
        setValue('patientName', data.patientName);
        setValue('treatmentDate', data.treatmentDate);
        setValue('distanceKm', data.distanceKm);
        setValue('diagnosticCodes', data.diagnosticCodes.join(', '));
        toast.success('Data pulled from Dispatch & Inventory modules');
      } else {
        toast.error('No record found in internal modules for this ID');
      }
    } catch (error) {
      toast.error('Error pulling internal data');
    } finally {
      setIsPulling(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!pendingData) return;
    if (!signature) {
      toast.error('Digital signature is required before submission');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const currentUser = api.getCurrentUser();
      const claimNumber = generateClaimNumber();
      const claimData = {
        ...internalData,
        ...pendingData,
        claimNumber,
        diagnosticCodes: pendingData.diagnosticCodes.split(',').map(c => c.trim()).filter(Boolean),
        totalAmount: calculatedAmount,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        claimsOfficerId: currentUser?.id || 'admin',
        claimsOfficerEmail: currentUser?.email || 'admin@mars.com',
        claimsOfficerName: currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Admin',
        signature: signature,
        digitalStamp: {
          claimNumber,
          stampedAt: new Date().toISOString(),
          stampedBy: currentUser?.email || 'admin',
          hash: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
        },
        history: [{
          action: 'Claim Created',
          timestamp: new Date().toISOString(),
          userId: currentUser?.id || 'admin',
          userEmail: currentUser?.email || 'admin@mars.co.zw',
          userName: currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Admin'
        }]
      };

      await api.createClaim(claimData);
      
      // Mark all notifications for this call sheet as processed
      await markCallSheetAsProcessed(pendingData.callSheetNumber);
      
      toast.success('Claim signed, stamped and submitted successfully');
      setShowConfirmation(false);
      setPendingData(null);
      setCalculatedAmount(null);
      setVerificationStatus('idle');
      setVerifiedMember(null);
      
      // Reset signature only if it wasn't the saved one
      if (signature !== currentUser?.signature) {
        setSignature(null);
      }
      
      setInternalData(null);
    } catch (error) {
      console.error('Submission error:', error);
      toast.error('Failed to submit claim');
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearSignature = () => {
    sigCanvas.current?.clear();
    setSignature(null);
  };

  const saveSignature = () => {
    if (sigCanvas.current?.isEmpty()) {
      toast.error('Please provide a signature');
      return;
    }
    const dataUrl = sigCanvas.current?.toDataURL('image/png');
    setSignature(dataUrl || null);
    setIsStamping(true);
    setTimeout(() => setIsStamping(false), 2000);
    toast.success('Digital signature captured and claim stamped');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 bg-[#0a1d37] text-white flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Digital Intake</h3>
            <p className="text-xs text-gray-400">Capture and verify claim details</p>
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isDigitizing}
            className="flex items-center gap-2 px-4 py-2 bg-[#c4263a] hover:bg-[#c4263a]/90 rounded-xl transition-colors disabled:opacity-50"
          >
            {isDigitizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            <span className="text-sm font-semibold">Digitize Document</span>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept="image/*" 
          />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Call Sheet Info */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Call Sheet Number</label>
              <div className="relative">
                <input 
                  {...register('callSheetNumber')}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all pr-32"
                  placeholder="e.g. CS-8821"
                />
                <button
                  type="button"
                  onClick={() => handlePullData()}
                  disabled={isPulling}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-[#0a1d37] text-white text-[10px] font-bold rounded-lg hover:bg-black transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isPulling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Database className="w-3 h-3" />}
                  Pull Data
                </button>
              </div>
              {errors.callSheetNumber && <p className="text-red-500 text-xs mt-1">{errors.callSheetNumber.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Treatment Date</label>
              <input 
                {...register('treatmentDate')}
                type="date"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
              />
              {errors.treatmentDate && <p className="text-red-500 text-xs mt-1">{errors.treatmentDate.message}</p>}
            </div>

            {/* Member Info */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Patient Name</label>
              <input 
                {...register('patientName')}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                placeholder="Full Name"
              />
              {errors.patientName && <p className="text-red-500 text-xs mt-1">{errors.patientName.message}</p>}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2 space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Medical Aid Number</label>
                <input 
                  {...register('medicalAidNumber')}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                  placeholder="BV12345"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Suffix</label>
                <input 
                  {...register('medicalAidSuffix')}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                  placeholder="00"
                />
              </div>
            </div>
          </div>

          {/* Internal Module Data Display */}
          <AnimatePresence>
            {internalData && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-6 bg-blue-50/50 border border-blue-100 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                        <Database className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">Internal Module Sync</p>
                        <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Incident: {internalData.incidentId}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-blue-600 bg-blue-100/50 px-2 py-1 rounded-md">
                      <ShieldCheck className="w-3 h-3" />
                      VERIFIED SOURCE
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <MapPin className="w-3 h-3" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Location</span>
                      </div>
                      <p className="text-xs font-medium text-gray-700">{internalData.location}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <ClipboardList className="w-3 h-3" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Procedures</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {internalData.procedures.map(p => (
                          <span key={p} className="px-1.5 py-0.5 bg-white border border-blue-100 rounded text-[9px] font-bold text-blue-700">{p}</span>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-gray-400">
                        <Package className="w-3 h-3" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Equipment Used</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {internalData.equipmentUsed.map(e => (
                          <span key={e} className="px-1.5 py-0.5 bg-white border border-blue-100 rounded text-[9px] font-bold text-blue-700">{e}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Verification Section */}
          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center transition-colors",
                verificationStatus === 'success' ? "bg-green-100 text-green-600" : 
                verificationStatus === 'failed' ? "bg-red-100 text-red-600" : 
                isVerifying ? "bg-blue-100 text-blue-600" : "bg-gray-200 text-gray-500"
              )}>
                {isVerifying ? <Loader2 className="w-6 h-6 animate-spin" /> :
                 verificationStatus === 'success' ? <CheckCircle2 className="w-6 h-6" /> : 
                 verificationStatus === 'failed' ? <XCircle className="w-6 h-6" /> : <Search className="w-6 h-6" />}
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Health263 Eligibility Engine</p>
                <p className="text-xs text-gray-500">
                  {isVerifying ? "Verifying with Health263 central system..." :
                   verificationStatus === 'success' ? "Member is Active (Verified via Health263)" : 
                   verificationStatus === 'failed' ? "Member is Inactive/Not Found (Health263)" : "Automatic verification via Health263 API"}
                </p>
              </div>
            </div>
            {verificationStatus === 'failed' && (
              <button 
                type="button"
                onClick={handleVerify}
                disabled={isVerifying}
                className="px-6 py-2 bg-[#0a1d37] text-white text-sm font-bold rounded-xl hover:bg-black transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                Retry Verification
              </button>
            )}
          </div>

          {/* Calculation Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Diagnostic Codes (Comma separated)</label>
              <input 
                {...register('diagnosticCodes')}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                placeholder="H33, H34"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Distance (KM)</label>
              <input 
                {...register('distanceKm', { valueAsNumber: true })}
                type="number"
                step="any"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                placeholder="0.0"
              />
            </div>
          </div>

          <div className="p-6 bg-[#c4263a]/5 rounded-2xl border border-[#c4263a]/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#c4263a] rounded-full flex items-center justify-center text-white">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Tariff & Calculation Engine</p>
                <p className="text-xs text-gray-500">Calculated at $30 base rate + $5 per 1km</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-[#c4263a] uppercase tracking-wider">Total Amount</p>
              <p className="text-2xl font-black text-gray-900">
                {calculatedAmount !== null ? `$${calculatedAmount.toFixed(2)}` : '--'}
              </p>
            </div>
            <button 
              type="button"
              onClick={handleCalculate}
              className="px-6 py-2 bg-[#c4263a] text-white text-sm font-bold rounded-xl hover:bg-[#c4263a]/90 transition-colors"
            >
              Calculate
            </button>
          </div>

          <button 
            type="submit"
            className="w-full py-4 bg-[#0a1d37] text-white font-bold rounded-xl hover:bg-black transition-all shadow-lg shadow-black/10 flex items-center justify-center gap-2"
          >
            Submit Claim to Orchestration
          </button>
        </form>
      </div>

      {/* Confirmation Dialog */}
      <AnimatePresence>
        {showConfirmation && pendingData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 bg-[#0a1d37] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#c4263a] rounded-xl flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Confirm Submission</h3>
                    <p className="text-xs text-gray-400">Review claim details before final processing</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowConfirmation(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-8 space-y-6 overflow-y-auto flex-1">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Patient Name</p>
                    <p className="text-sm font-bold text-gray-900">{pendingData.patientName}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Call Sheet</p>
                    <p className="text-sm font-bold text-gray-900">{pendingData.callSheetNumber}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Medical Aid</p>
                    <p className="text-sm font-bold text-gray-900">{pendingData.medicalAidNumber} / {pendingData.medicalAidSuffix}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Treatment Date</p>
                    <p className="text-sm font-bold text-gray-900">{pendingData.treatmentDate}</p>
                  </div>
                </div>

                {internalData && (
                  <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-3">
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1.5">
                      <Database className="w-3 h-3" />
                      Internal Module Data Review
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Procedures</p>
                        <div className="flex flex-wrap gap-1">
                          {internalData.procedures.map(p => (
                            <span key={p} className="px-1.5 py-0.5 bg-white border border-blue-100 rounded text-[8px] font-bold text-blue-700">{p}</span>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Equipment</p>
                        <div className="flex flex-wrap gap-1">
                          {internalData.equipmentUsed.map(e => (
                            <span key={e} className="px-1.5 py-0.5 bg-white border border-blue-100 rounded text-[8px] font-bold text-blue-700">{e}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-blue-100 flex justify-between items-center">
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Distance Traveled</p>
                      <p className="text-xs font-bold text-blue-700">{pendingData.distanceKm} KM</p>
                    </div>
                  </div>
                )}

                <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between relative overflow-hidden">
                  <AnimatePresence>
                    {signature && (
                      <motion.div 
                        initial={{ scale: 2, opacity: 0, rotate: -20 }}
                        animate={{ scale: 1, opacity: 1, rotate: -15 }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      >
                        <div 
                          className="border-4 px-4 py-2 rounded-xl font-black text-2xl uppercase tracking-tighter transform"
                          style={{ borderColor: `${stampSettings?.color || '#ef4444'}4d`, color: `${stampSettings?.color || '#ef4444'}4d` }}
                        >
                          {stampSettings?.text || 'DIGITALLY STAMPED'}
                          <div className="text-[8px] mt-1 font-mono">{new Date().toISOString()}</div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  
                  <div className="relative z-10">
                    <p className="text-[10px] font-bold text-[#c4263a] uppercase tracking-widest">Calculated Amount</p>
                    <p className="text-3xl font-black text-gray-900 mt-1">${calculatedAmount?.toFixed(2)}</p>
                  </div>
                  <div className="text-right relative z-10">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</p>
                    <div className="flex items-center gap-1.5 text-green-600 mt-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-sm font-bold">Verified</span>
                    </div>
                  </div>
                </div>

                {/* Signature Pad */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PenTool className="w-4 h-4 text-gray-400" />
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Digital Signature</p>
                    </div>
                    {signature && (
                      <button 
                        onClick={clearSignature}
                        className="text-[10px] font-bold text-red-500 uppercase hover:underline"
                      >
                        Clear & Resign
                      </button>
                    )}
                  </div>
                  
                  <div className="relative group">
                    {!signature ? (
                      <div className="border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 overflow-hidden transition-colors group-hover:border-[#c4263a]/30">
                        <SignatureCanvas 
                          ref={sigCanvas}
                          penColor="#0a1d37"
                          canvasProps={{
                            className: "w-full h-32 cursor-crosshair"
                          }}
                        />
                        <div className="absolute bottom-3 right-3">
                          <button 
                            onClick={saveSignature}
                            className="px-4 py-2 bg-[#0a1d37] text-white text-[10px] font-bold rounded-lg hover:bg-black transition-colors shadow-lg shadow-black/10"
                          >
                            Capture Signature
                          </button>
                        </div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-20 flex flex-col items-center gap-1">
                          <PenTool className="w-8 h-8" />
                          <p className="text-[10px] font-bold uppercase tracking-widest">Sign Here</p>
                        </div>
                      </div>
                    ) : (
                      <div className="border-2 border-green-100 rounded-2xl bg-green-50/30 p-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white rounded-xl border border-green-100 p-1">
                            <img src={signature} alt="Signature" className="w-full h-full object-contain" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">
                              {signature === api.getCurrentUser()?.signature ? "Using Saved Signature" : "Signature Captured"}
                            </p>
                            <p className="text-[10px] text-gray-500 font-medium italic">Digitally verified by {api.getCurrentUser()?.email}</p>
                          </div>
                        </div>
                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-gray-50 border-t border-gray-100 flex gap-4 shrink-0">
                <button 
                  onClick={() => setShowConfirmation(false)}
                  className="flex-1 py-4 px-6 bg-white text-gray-600 font-bold rounded-2xl border border-gray-200 hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleFinalSubmit}
                  disabled={isSubmitting}
                  className="flex-[2] py-4 px-6 bg-[#0a1d37] text-white font-bold rounded-2xl hover:bg-black transition-all shadow-lg shadow-black/10 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirm & Submit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
