import { useState, useEffect } from 'react';
import { X, Building, User, CheckCircle2, Lock, AlertCircle, Clock } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import type { Incident } from '@/app/utils/mockData';
import { submitHandover } from '@/app/services/incidents';
import { getHospitals, type Hospital } from '@/app/services/hospitals';

interface HandoverFormProps {
  incident: Incident;
  ambulanceId: string;
  driverName: string;
  onClose: () => void;
  onComplete: () => void;
}

export function HandoverForm({ 
  incident, 
  ambulanceId, 
  driverName, 
  onClose, 
  onComplete 
}: HandoverFormProps) {
  const [facility, setFacility] = useState('');
  const [customFacility, setCustomFacility] = useState('');
  const [receivingClinician, setReceivingClinician] = useState('');
  const [clinicianRole, setClinicianRole] = useState('');
  const [handoverTime, setHandoverTime] = useState(new Date().toTimeString().slice(0, 5));
  const [handoverNotes, setHandoverNotes] = useState('');
  const [patientConditionOnHandover, setPatientConditionOnHandover] = useState<'stable' | 'critical' | 'improving' | 'deteriorating'>('stable');
  const [isCompleting, setIsCompleting] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [formErrors, setFormErrors] = useState<{ facility?: string; clinician?: string }>({});
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  // Load hospitals from API on mount; fall back to empty (Select will show loading state)
  useEffect(() => {
    getHospitals().then(setHospitals).catch(() => {});
  }, []);

  const handleComplete = () => {
    const errors: typeof formErrors = {};
    if (!facility) errors.facility = 'Please select a facility';
    if (!receivingClinician.trim()) errors.clinician = 'Clinician name is required';
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setShowConfirmation(true);
  };

  const confirmHandover = async () => {
    setIsCompleting(true);
    const resolvedFacility = facility === 'Other' ? (customFacility.trim() || 'Other') : facility;
    await submitHandover(incident.id, {
      facility: resolvedFacility,
      receivingClinician,
      clinicianRole: clinicianRole || undefined,
      handoverTime,
      patientConditionOnHandover,
      handoverNotes: handoverNotes || undefined,
      driverName,
    });
    setIsCompleting(false);
    onComplete();
  };

  if (showConfirmation) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <Card className="border-2 border-orange-600">
            <CardContent className="pt-6 space-y-6">
              <div className="text-center space-y-3">
                <div className="h-20 w-20 rounded-full bg-orange-100 mx-auto flex items-center justify-center">
                  <Lock className="h-10 w-10 text-orange-600" />
                </div>
                <h2 className="text-2xl font-bold">Confirm Handover</h2>
                <p className="text-gray-600">
                  Once confirmed, the clinical data will be locked and cannot be edited.
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Incident:</span>
                  <span className="font-semibold">{incident.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Facility:</span>
                  <span className="font-semibold">{facility}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Received by:</span>
                  <span className="font-semibold">{receivingClinician}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Time:</span>
                  <span className="font-semibold">{handoverTime}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={confirmHandover}
                  disabled={isCompleting}
                  className="w-full h-14 text-base bg-orange-600 hover:bg-orange-700"
                >
                  {isCompleting ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-5 w-5" />
                      Confirm & Complete Incident
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => setShowConfirmation(false)}
                  variant="outline"
                  className="w-full h-12"
                  disabled={isCompleting}
                >
                  Go Back
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      {/* Header */}
      <div className="bg-orange-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Patient Handover</h1>
            <p className="text-xs opacity-90">{incident.id} • {ambulanceId}</p>
          </div>
          <button onClick={onClose} className="p-2">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 pb-32">
        {/* Warning Banner */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-900">
              <p className="font-semibold">Important</p>
              <p className="text-xs mt-1">
                Completing this handover will lock all clinical data and mark the incident as complete. 
                Ensure all PCR and inventory records are accurate before proceeding.
              </p>
            </div>
          </div>
        </div>

        {/* Patient Summary */}
        <Card className="border-2 border-gray-300">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Patient Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-600">Patient:</p>
                <p className="font-semibold">{incident.patientInfo?.name || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-gray-600">Age / Gender:</p>
                <p className="font-semibold">
                  {incident.patientInfo?.age || 'N/A'} yrs • {incident.patientInfo?.gender || 'N/A'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-600">Incident Type:</p>
                <p className="font-semibold">{incident.type}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Receiving Facility */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Building className="h-5 w-5 text-orange-600" />
              Receiving Facility *
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="facility" className="text-sm font-medium">Hospital / Clinic</Label>
              <Select value={facility} onValueChange={(v) => { setFacility(v); setFormErrors(p => ({ ...p, facility: undefined })); }}>
                <SelectTrigger className={`mt-1 h-12${formErrors.facility ? ' border-red-500' : ''}`}>
                  <SelectValue placeholder="Select facility" />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.map((h) => (
                    <SelectItem key={h.id} value={h.name}>
                      {h.name}{h.city !== 'Harare' ? ` (${h.city})` : ''}
                    </SelectItem>
                  ))}
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
              {formErrors.facility && <p className="text-sm text-red-500 mt-1">{formErrors.facility}</p>}
            </div>

            {facility === 'Other' && (
              <div>
                <Label htmlFor="customFacility" className="text-sm font-medium">Specify Facility</Label>
                <Input
                  id="customFacility"
                  value={customFacility}
                  onChange={(e) => setCustomFacility(e.target.value)}
                  placeholder="Enter facility name"
                  className="mt-1 h-12 text-base"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Receiving Clinician */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Receiving Clinician *
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="receivingClinician" className="text-sm font-medium">Name</Label>
              <Input
                id="receivingClinician"
                value={receivingClinician}
                onChange={(e) => { setReceivingClinician(e.target.value); setFormErrors(p => ({ ...p, clinician: undefined })); }}
                placeholder="Enter clinician name"
                className={`mt-1 h-12 text-base${formErrors.clinician ? ' border-red-500' : ''}`}
              />
              {formErrors.clinician && <p className="text-sm text-red-500 mt-1">{formErrors.clinician}</p>}
            </div>

            <div>
              <Label htmlFor="clinicianRole" className="text-sm font-medium">Role / Title (optional)</Label>
              <Select value={clinicianRole} onValueChange={setClinicianRole}>
                <SelectTrigger className="mt-1 h-12">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Doctor">Doctor</SelectItem>
                  <SelectItem value="Nurse">Nurse</SelectItem>
                  <SelectItem value="Registrar">Registrar</SelectItem>
                  <SelectItem value="Emergency Physician">Emergency Physician</SelectItem>
                  <SelectItem value="Triage Nurse">Triage Nurse</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="handoverTime" className="text-sm font-medium">Handover Time</Label>
              <Input
                id="handoverTime"
                type="time"
                value={handoverTime}
                onChange={(e) => setHandoverTime(e.target.value)}
                className="mt-1 h-12 text-base"
              />
            </div>
          </CardContent>
        </Card>

        {/* Patient Condition on Handover */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-5 w-5 text-purple-600" />
              Condition on Handover
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-sm font-medium mb-2 block">Patient Status</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'stable', label: 'Stable', color: 'bg-green-600' },
                  { value: 'critical', label: 'Critical', color: 'bg-red-600' },
                  { value: 'improving', label: 'Improving', color: 'bg-blue-600' },
                  { value: 'deteriorating', label: 'Deteriorating', color: 'bg-orange-600' }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setPatientConditionOnHandover(option.value as any)}
                    className={`p-3 rounded-lg border-2 font-semibold transition-all ${
                      patientConditionOnHandover === option.value
                        ? `${option.color} text-white border-transparent`
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Handover Notes */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Final Handover Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              placeholder="Summary for receiving team, any changes during transport, special instructions..."
              className="min-h-32 text-base"
            />
          </CardContent>
        </Card>

        {/* Timeline Summary */}
        <Card className="bg-gray-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Incident Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {incident.timeline.map((event, index) => (
                <div key={index} className="flex gap-3 text-sm">
                  <span className="text-gray-500 min-w-[70px] text-xs">{event.time}</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{event.event}</p>
                    <p className="text-xs text-gray-500">{event.user}</p>
                  </div>
                </div>
              ))}
              <div className="flex gap-3 text-sm pt-2 border-t">
                <span className="text-gray-500 min-w-[70px] text-xs">{handoverTime || 'Pending'}</span>
                <div className="flex-1">
                  <p className="font-medium text-sm">Handover Complete</p>
                  <p className="text-xs text-gray-500">{driverName}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex gap-2">
              <Lock className="h-5 w-5 text-blue-600 flex-shrink-0" />
              <div className="text-sm text-blue-900">
                <p className="font-semibold">Data Protection</p>
                <p className="text-xs mt-1">
                  All patient care records, inventory usage, and handover details will be locked 
                  and stored securely for audit and billing purposes.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 space-y-2">
        <Button
          onClick={handleComplete}
          disabled={!facility || !receivingClinician}
          className="w-full h-14 text-base bg-orange-600 hover:bg-orange-700"
        >
          <CheckCircle2 className="mr-2 h-5 w-5" />
          Complete Handover
        </Button>
        <Button
          onClick={onClose}
          variant="outline"
          className="w-full h-12"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
