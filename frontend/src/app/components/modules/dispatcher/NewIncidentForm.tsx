import { useState, useEffect } from 'react';
import { X, Phone, User, MapPin, AlertTriangle, FileText, Plus, Trash2, CreditCard, Shield } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Badge } from '@/app/components/ui/badge';
import { SearchableSelect, type SelectOption } from '@/app/components/ui/SearchableSelect';
import { getMedicalAidProviders, type MedicalAidProvider } from '@/app/services/medicalAids';
import { getHospitals, type Hospital } from '@/app/services/hospitals';

interface PatientForm {
  name: string;
  age: string;
  gender: string;
  consciousness: string;
  conditionSummary: string;
  paymentMethod: string;
  medicalAidProviderId: string;
  medicalAidMembership: string;
  subscriptionNote: string;
}

const defaultPatient = (): PatientForm => ({
  name: '',
  age: '',
  gender: '',
  consciousness: '',
  conditionSummary: '',
  paymentMethod: '',
  medicalAidProviderId: '',
  medicalAidMembership: '',
  subscriptionNote: '',
});

interface NewIncidentFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (incident: any) => void;
}

const INCIDENT_TYPES: SelectOption[] = [
  { value: 'Cardiac Arrest', label: 'Cardiac Arrest' },
  { value: 'Respiratory Distress', label: 'Respiratory Distress' },
  { value: 'Motor Vehicle Accident', label: 'Motor Vehicle Accident' },
  { value: 'Fall/Trauma', label: 'Fall/Trauma' },
  { value: 'Stroke', label: 'Stroke' },
  { value: 'Seizure', label: 'Seizure' },
  { value: 'Diabetic Emergency', label: 'Diabetic Emergency' },
  { value: 'Overdose/Poisoning', label: 'Overdose/Poisoning' },
  { value: 'Burn Injury', label: 'Burn Injury' },
  { value: 'Obstetric Emergency', label: 'Obstetric Emergency' },
  { value: 'Medical Emergency', label: 'Medical Emergency' },
  { value: 'Industrial Accident', label: 'Industrial Accident' },
  { value: 'Other', label: 'Other' },
];

export function NewIncidentForm({ open, onClose, onSubmit }: NewIncidentFormProps) {
  const [medicalAidProviders, setMedicalAidProviders] = useState<MedicalAidProvider[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  useEffect(() => {
    if (open) {
      getMedicalAidProviders().then(setMedicalAidProviders).catch(() => {});
      getHospitals().then(setHospitals).catch(() => {});
    }
  }, [open]);

  const providerOptions: SelectOption[] = medicalAidProviders.map((p) => ({ value: p.id, label: p.name }));
  const hospitalOptions: SelectOption[] = hospitals.map((h) => ({ value: h.id, label: `${h.name}${h.city ? ` — ${h.city}` : ''}` }));

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    // Caller Information
    callerName: '',
    callerPhone: '',
    callerRelationship: '',
    callerAnonymous: false,
    callerPhoneUnavailableReason: '',

    // Incident Details
    incidentType: '',
    priority: 'medium' as 'critical' | 'urgent' | 'medium' | 'low',
    description: '',

    // Escalation flags
    policeRequired: false,
    fireRequired: false,

    // Location
    address: '',
    landmark: '',
    coordinates: '',

    // Destination hospital (optional at call stage)
    destinationHospitalId: '',

    // Payment (incident-level — applies when single patient or as default)
    paymentMethod: '',
    medicalAidProviderId: '',
    medicalAidMembership: '',
    subscriptionNote: '',
    preauthRequired: false,
    preauthCode: '',

    // Medical Information from Caller
    chiefComplaint: '',
    consciousness: '',
    breathing: '',
    medicalHistory: '',
    allergies: '',
    medications: '',

    // Additional Notes
    additionalNotes: '',
  });

  // Multi-patient support
  const [patientCount, setPatientCount] = useState(1);
  const [patients, setPatients] = useState<PatientForm[]>([defaultPatient()]);
  const [expandedPatient, setExpandedPatient] = useState<number | null>(0);

  // Multiple Casualty Incident (MCI)
  const [isMci, setIsMci] = useState(false);
  const [mciCount, setMciCount] = useState('');
  const [mciTriage, setMciTriage] = useState<string[]>([]);

  const updatePatient = (index: number, field: keyof PatientForm, value: string) => {
    setPatients((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  };

  const handlePatientCountChange = (count: number) => {
    const clamped = Math.max(1, Math.min(10, count));
    setPatientCount(clamped);
    setPatients((prev) => {
      if (clamped > prev.length) {
        return [...prev, ...Array(clamped - prev.length).fill(null).map(defaultPatient)];
      }
      return prev.slice(0, clamped);
    });
  };

  const set = (field: string, value: any) =>
    setFormData((prev) => ({ ...prev, [field]: value }));
  const clearError = (field: string) =>
    setFormErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};

    // Caller name — allow "Bystander" / "Anonymous" when anonymous flag set
    if (!formData.callerAnonymous && !formData.callerName.trim()) {
      errors.callerName = 'Caller name is required';
    }
    // Caller phone — required unless anonymous override
    if (!formData.callerAnonymous && !formData.callerPhone.trim()) {
      errors.callerPhone = 'Caller phone is required';
    }
    if (formData.callerAnonymous && !formData.callerPhone.trim() && !formData.callerPhoneUnavailableReason.trim()) {
      errors.callerPhoneUnavailableReason = 'Please provide a reason the phone number is unavailable';
    }

    if (!formData.incidentType) errors.incidentType = 'Incident type is required';
    if (!formData.description.trim()) errors.description = 'Emergency call summary is required';
    if (!formData.address.trim()) errors.address = 'Address is required';

    // Payment method is mandatory
    if (!formData.paymentMethod) errors.paymentMethod = 'Payment method is required';
    if (formData.paymentMethod === 'medical_aid' && !formData.medicalAidProviderId) {
      errors.medicalAidProviderId = 'Medical aid provider is required';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    const resolvedCallerName = formData.callerAnonymous
      ? (formData.callerName.trim() || 'Bystander')
      : formData.callerName.trim();

    const destinationHospital = hospitals.find((h) => h.id === formData.destinationHospitalId);

    const newIncident = {
      type: formData.incidentType,
      priority: formData.priority,
      status: 'incoming',
      caller: {
        name: resolvedCallerName,
        phone: formData.callerPhone || '',
        relationship: formData.callerRelationship || undefined,
      },
      callerAnonymous: formData.callerAnonymous,
      callerPhoneUnavailableReason: formData.callerPhoneUnavailableReason || undefined,
      location: {
        address: formData.address,
        coordinates: formData.coordinates || undefined,
        landmark: formData.landmark || undefined,
      },
      // Primary/single-patient info (backward-compat)
      patientInfo: patients[0]
        ? {
            name: patients[0].name || undefined,
            age: patients[0].age ? parseInt(patients[0].age) : undefined,
            gender: patients[0].gender || undefined,
            membership: patients[0].medicalAidMembership || undefined,
          }
        : {},
      emergencyCallSummary: formData.description,
      medicalInfo: {
        chiefComplaint: formData.chiefComplaint || undefined,
        consciousness: formData.consciousness || undefined,
        breathing: formData.breathing || undefined,
        medicalHistory: formData.medicalHistory || undefined,
        allergies: formData.allergies || undefined,
        medications: formData.medications || undefined,
      },
      paymentMethod: formData.paymentMethod,
      medicalAidProviderId: formData.medicalAidProviderId || undefined,
      medicalAidMembership: formData.medicalAidMembership || undefined,
      policeRequired: formData.policeRequired,
      fireRequired: formData.fireRequired,
      preauthRequired: formData.preauthRequired,
      preauthCode: formData.preauthCode || undefined,
      isMci,
      mciEstimatedCount: isMci && mciCount ? parseInt(mciCount) : undefined,
      mciTriageCategories: isMci && mciTriage.length ? mciTriage : undefined,
      destinationHospitalId: formData.destinationHospitalId || undefined,
      destinationHospitalName: destinationHospital?.name,
      // Multi-patient list (submitted separately after incident creation if count > 1)
      patients: patientCount > 1 ? patients : undefined,
      notes: formData.additionalNotes || '',
      timeline: [
        {
          timestamp: new Date().toLocaleTimeString('en-GB'),
          event: 'Emergency call received',
          user: 'Dispatcher',
        },
      ],
    };

    onSubmit(newIncident);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setFormData({
      callerName: '', callerPhone: '', callerRelationship: '',
      callerAnonymous: false, callerPhoneUnavailableReason: '',
      incidentType: '', priority: 'medium', description: '',
      policeRequired: false, fireRequired: false,
      address: '', landmark: '', coordinates: '', destinationHospitalId: '',
      paymentMethod: '', medicalAidProviderId: '', medicalAidMembership: '', subscriptionNote: '',
      preauthRequired: false, preauthCode: '',
      chiefComplaint: '', consciousness: '', breathing: '',
      medicalHistory: '', allergies: '', medications: '',
      additionalNotes: '',
    });
    setPatientCount(1);
    setPatients([defaultPatient()]);
    setExpandedPatient(0);
    setFormErrors({});
    setIsMci(false);
    setMciCount('');
    setMciTriage([]);
  };

  const providerName = (id: string) => medicalAidProviders.find((p) => p.id === id)?.name ?? '';

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <div className="h-10 w-10 bg-red-600 rounded-lg flex items-center justify-center">
              <Phone className="h-5 w-5 text-white" />
            </div>
            Log Emergency Call
          </DialogTitle>
          <DialogDescription>
            Record all details from the emergency call. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* ── Caller Information ── */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Phone className="h-5 w-5 text-red-600" />
              Caller Information
            </h3>

            {/* Anonymous / Bystander toggle */}
            <div className="flex items-center gap-2 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <Checkbox
                id="callerAnonymous"
                checked={formData.callerAnonymous}
                onCheckedChange={(checked) => {
                  set('callerAnonymous', !!checked);
                  if (checked) {
                    set('callerName', 'Bystander');
                    clearError('callerName');
                  } else {
                    set('callerName', '');
                  }
                  clearError('callerPhone');
                  clearError('callerPhoneUnavailableReason');
                }}
              />
              <Label htmlFor="callerAnonymous" className="font-medium cursor-pointer">
                Anonymous / Bystander call
              </Label>
              {formData.callerAnonymous && (
                <Badge variant="secondary" className="ml-2 bg-amber-100 text-amber-800">Caller may be unknown</Badge>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="callerName">Caller Name *</Label>
                <Input
                  id="callerName"
                  value={formData.callerName}
                  onChange={(e) => { set('callerName', e.target.value); clearError('callerName'); }}
                  placeholder={formData.callerAnonymous ? 'Bystander' : 'Full name of caller'}
                  disabled={formData.callerAnonymous}
                  className={formErrors.callerName ? 'border-red-500' : ''}
                />
                {formErrors.callerName && <p className="text-sm text-red-500 mt-1">{formErrors.callerName}</p>}
              </div>
              <div>
                <Label htmlFor="callerPhone">
                  Caller Phone {formData.callerAnonymous ? '(if available)' : '*'}
                </Label>
                <Input
                  id="callerPhone"
                  type="tel"
                  value={formData.callerPhone}
                  onChange={(e) => { set('callerPhone', e.target.value); clearError('callerPhone'); clearError('callerPhoneUnavailableReason'); }}
                  placeholder="+263 77 123 4567"
                  className={formErrors.callerPhone ? 'border-red-500' : ''}
                />
                {formErrors.callerPhone && <p className="text-sm text-red-500 mt-1">{formErrors.callerPhone}</p>}
              </div>

              {/* Show unavailability reason only when anonymous and no phone */}
              {formData.callerAnonymous && !formData.callerPhone && (
                <div className="md:col-span-2">
                  <Label htmlFor="callerPhoneUnavailableReason">
                    Reason phone unavailable *
                  </Label>
                  <Input
                    id="callerPhoneUnavailableReason"
                    value={formData.callerPhoneUnavailableReason}
                    onChange={(e) => { set('callerPhoneUnavailableReason', e.target.value); clearError('callerPhoneUnavailableReason'); }}
                    placeholder="e.g., Caller disconnected, payphone, refused to provide"
                    className={formErrors.callerPhoneUnavailableReason ? 'border-red-500' : ''}
                  />
                  {formErrors.callerPhoneUnavailableReason && (
                    <p className="text-sm text-red-500 mt-1">{formErrors.callerPhoneUnavailableReason}</p>
                  )}
                </div>
              )}

              <div className="md:col-span-2">
                <Label htmlFor="callerRelationship">Relationship to Patient</Label>
                <Input
                  id="callerRelationship"
                  value={formData.callerRelationship}
                  onChange={(e) => set('callerRelationship', e.target.value)}
                  placeholder="e.g., Family member, Witness, Self, Healthcare provider"
                />
              </div>
            </div>
          </div>

          {/* ── Emergency Details ── */}
          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Emergency Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Incident Type *</Label>
                <SearchableSelect
                  options={INCIDENT_TYPES}
                  value={formData.incidentType}
                  onChange={(v) => { set('incidentType', v); clearError('incidentType'); }}
                  placeholder="Select incident type"
                  searchPlaceholder="Search incident types..."
                  hasError={!!formErrors.incidentType}
                />
                {formErrors.incidentType && <p className="text-sm text-red-500 mt-1">{formErrors.incidentType}</p>}
              </div>
              <div>
                <Label htmlFor="priority">Priority Level *</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: any) => set('priority', value)}
                >
                  <SelectTrigger id="priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-red-600"></span>
                        CRITICAL - Life-threatening
                      </span>
                    </SelectItem>
                    <SelectItem value="urgent">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-orange-600"></span>
                        URGENT - Serious condition
                      </span>
                    </SelectItem>
                    <SelectItem value="medium">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-yellow-600"></span>
                        MEDIUM - Stable but requires transport
                      </span>
                    </SelectItem>
                    <SelectItem value="low">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-blue-600"></span>
                        LOW - Non-urgent
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="description">Emergency Call Summary *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => { set('description', e.target.value); clearError('description'); }}
                  placeholder="Detailed description of what the caller reported — symptoms, circumstances, scene conditions..."
                  rows={4}
                  className={`resize-none${formErrors.description ? ' border-red-500' : ''}`}
                />
                {formErrors.description
                  ? <p className="text-sm text-red-500 mt-1">{formErrors.description}</p>
                  : <p className="text-xs text-gray-500 mt-1">Record exactly what the caller described</p>
                }
              </div>

              {/* Escalation flags */}
              <div className="md:col-span-2 flex flex-wrap gap-6 pt-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="policeRequired"
                    checked={formData.policeRequired}
                    onCheckedChange={(c) => set('policeRequired', !!c)}
                  />
                  <Label htmlFor="policeRequired" className="cursor-pointer flex items-center gap-1">
                    <Shield className="h-4 w-4 text-blue-600" />
                    Police required
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="fireRequired"
                    checked={formData.fireRequired}
                    onCheckedChange={(c) => set('fireRequired', !!c)}
                  />
                  <Label htmlFor="fireRequired" className="cursor-pointer flex items-center gap-1">
                    <AlertTriangle className="h-4 w-4 text-orange-600" />
                    Fire Brigade required
                  </Label>
                </div>
              </div>
            </div>
          </div>

          {/* ── Location Information ── */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-600" />
              Location Information
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="address">Address *</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => { set('address', e.target.value); clearError('address'); }}
                  placeholder="Street address, suburb, city"
                  className={formErrors.address ? 'border-red-500' : ''}
                />
                {formErrors.address && <p className="text-sm text-red-500 mt-1">{formErrors.address}</p>}
              </div>
              <div>
                <Label htmlFor="landmark">Landmark / Additional Location Details</Label>
                <Input
                  id="landmark"
                  value={formData.landmark}
                  onChange={(e) => set('landmark', e.target.value)}
                  placeholder="e.g., Near Borrowdale Shopping Centre, Behind fuel station"
                />
              </div>
              <div>
                <Label htmlFor="coordinates">GPS Coordinates (if available)</Label>
                <Input
                  id="coordinates"
                  value={formData.coordinates}
                  onChange={(e) => set('coordinates', e.target.value)}
                  placeholder="e.g., -17.8292, 31.0522"
                />
              </div>
              <div>
                <Label>Destination Hospital (if known)</Label>
                <SearchableSelect
                  options={hospitalOptions}
                  value={formData.destinationHospitalId}
                  onChange={(v) => set('destinationHospitalId', v)}
                  placeholder="Select destination hospital..."
                  searchPlaceholder="Search hospitals..."
                />
              </div>
            </div>
          </div>

          {/* ── Payment Method ── */}
          <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              Payment Method *
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label>Payment Method *</Label>
                <Select
                  value={formData.paymentMethod}
                  onValueChange={(v) => { set('paymentMethod', v); set('medicalAidProviderId', ''); clearError('paymentMethod'); clearError('medicalAidProviderId'); }}
                >
                  <SelectTrigger className={formErrors.paymentMethod ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="medical_aid">Medical Aid</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="subscription">Subscription / Other</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.paymentMethod && <p className="text-sm text-red-500 mt-1">{formErrors.paymentMethod}</p>}
              </div>

              {formData.paymentMethod === 'medical_aid' && (
                <>
                  <div className="md:col-span-2">
                    <Label>Medical Aid Provider *</Label>
                    <SearchableSelect
                      options={providerOptions}
                      value={formData.medicalAidProviderId}
                      onChange={(v) => { set('medicalAidProviderId', v); clearError('medicalAidProviderId'); }}
                      placeholder="Select provider..."
                      searchPlaceholder="Search medical aid providers..."
                      hasError={!!formErrors.medicalAidProviderId}
                    />
                    {formErrors.medicalAidProviderId && (
                      <p className="text-sm text-red-500 mt-1">{formErrors.medicalAidProviderId}</p>
                    )}
                    {formData.medicalAidProviderId && (
                      <p className="text-xs text-emerald-700 mt-1">Selected: {providerName(formData.medicalAidProviderId)}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="medicalAidMembership">Membership Number (optional)</Label>
                    <Input
                      id="medicalAidMembership"
                      value={formData.medicalAidMembership}
                      onChange={(e) => set('medicalAidMembership', e.target.value)}
                      placeholder="e.g., 123456789"
                    />
                  </div>
                  {/* Pre-Authorization */}
                  <div className="md:col-span-2 flex items-start gap-4">
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="checkbox"
                        id="preauthRequired"
                        title="Pre-authorization required"
                        checked={formData.preauthRequired}
                        onChange={(e) => set('preauthRequired', e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor="preauthRequired" className="cursor-pointer font-normal">
                        Pre-authorization required
                      </Label>
                    </div>
                    {formData.preauthRequired && (
                      <div className="flex-1">
                        <Label htmlFor="preauthCode">Pre-auth Code</Label>
                        <Input
                          id="preauthCode"
                          value={formData.preauthCode}
                          onChange={(e) => set('preauthCode', e.target.value)}
                          placeholder="Enter pre-authorization code"
                          className="mt-1"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {formData.paymentMethod === 'cash' && (
                <div className="md:col-span-2">
                  <Badge className="bg-yellow-100 text-yellow-800 border border-yellow-300 px-3 py-1 text-sm">
                    Cash-paying patient — confirm payment arrangement before dispatch
                  </Badge>
                </div>
              )}

              {formData.paymentMethod === 'subscription' && (
                <div className="md:col-span-2">
                  <Label htmlFor="subscriptionNote">Subscription / Other — details</Label>
                  <Input
                    id="subscriptionNote"
                    value={formData.subscriptionNote}
                    onChange={(e) => set('subscriptionNote', e.target.value)}
                    placeholder="e.g., MARS Corporate subscription, EAP programme"
                  />
                </div>
              )}
            </div>
          </div>

          {/* ── Patient Information ── */}
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <User className="h-5 w-5 text-purple-600" />
                Patient Information
              </h3>
              {/* MCI toggle */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isMci"
                  title="Multiple Casualty Incident"
                  checked={isMci}
                  onChange={(e) => { setIsMci(e.target.checked); setMciCount(''); setMciTriage([]); }}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isMci" className="cursor-pointer text-sm font-medium text-purple-800">
                  Multiple Casualty (MCI)
                </Label>
              </div>
              <div className={`flex items-center gap-2 ${isMci ? 'hidden' : ''}`}>
                <Label className="text-sm font-medium">Number of patients:</Label>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => handlePatientCountChange(patientCount - 1)}
                    disabled={patientCount <= 1}
                  >-</Button>
                  <span className="w-6 text-center font-bold text-purple-700">{patientCount}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => handlePatientCountChange(patientCount + 1)}
                    disabled={patientCount >= 10}
                  >+</Button>
                </div>
                {patientCount > 1 && (
                  <Badge className="bg-purple-100 text-purple-800">{patientCount} casualties</Badge>
                )}
              </div>
            </div>

            {/* MCI fields — shown instead of individual patient entries */}
            {isMci && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div>
                  <Label htmlFor="mciCount">Estimated Casualty Count (optional)</Label>
                  <Input
                    id="mciCount"
                    type="number"
                    min="2"
                    value={mciCount}
                    onChange={(e) => setMciCount(e.target.value)}
                    placeholder="e.g. 12"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="mb-1 block">Triage Categories Present</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {(['Red', 'Yellow', 'Green', 'Black'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMciTriage((prev) =>
                          prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                        )}
                        className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                          mciTriage.includes(cat)
                            ? cat === 'Red' ? 'bg-red-600 text-white border-red-600'
                            : cat === 'Yellow' ? 'bg-yellow-400 text-gray-900 border-yellow-400'
                            : cat === 'Green' ? 'bg-green-600 text-white border-green-600'
                            : 'bg-gray-800 text-white border-gray-800'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className={`space-y-3 ${isMci ? 'hidden' : ''}`}>
              {patients.map((patient, idx) => (
                <div key={idx} className="border border-purple-200 rounded-md overflow-hidden">
                  <button
                    type="button"
                    className="w-full flex items-center justify-between px-4 py-2 bg-purple-100 hover:bg-purple-200 transition-colors"
                    onClick={() => setExpandedPatient(expandedPatient === idx ? null : idx)}
                  >
                    <span className="font-medium text-purple-800">
                      Patient {idx + 1}{patient.name ? ` — ${patient.name}` : ''}
                    </span>
                    <span className="text-purple-600 text-sm">{expandedPatient === idx ? '▲' : '▼'}</span>
                  </button>

                  {expandedPatient === idx && (
                    <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-white">
                      <div>
                        <Label>Name</Label>
                        <Input
                          value={patient.name}
                          onChange={(e) => updatePatient(idx, 'name', e.target.value)}
                          placeholder="Full name (if known)"
                        />
                      </div>
                      <div>
                        <Label>Age</Label>
                        <Input
                          type="number"
                          value={patient.age}
                          onChange={(e) => updatePatient(idx, 'age', e.target.value)}
                          placeholder="Age in years"
                          min="0" max="150"
                        />
                      </div>
                      <div>
                        <Label>Gender</Label>
                        <Select value={patient.gender} onValueChange={(v) => updatePatient(idx, 'gender', v)}>
                          <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Level of Consciousness</Label>
                        <Select value={patient.consciousness} onValueChange={(v) => updatePatient(idx, 'consciousness', v)}>
                          <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Alert and responsive">Alert and responsive</SelectItem>
                            <SelectItem value="Confused / disoriented">Confused / disoriented</SelectItem>
                            <SelectItem value="Responds to voice">Responds to voice</SelectItem>
                            <SelectItem value="Responds to pain only">Responds to pain only</SelectItem>
                            <SelectItem value="Unconscious">Unconscious</SelectItem>
                            <SelectItem value="Unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="md:col-span-2">
                        <Label>Condition Summary</Label>
                        <Input
                          value={patient.conditionSummary}
                          onChange={(e) => updatePatient(idx, 'conditionSummary', e.target.value)}
                          placeholder="Brief condition description"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── Medical Information from Caller ── */}
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-green-600" />
              Medical Information from Caller
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="chiefComplaint">Chief Complaint / Symptoms</Label>
                <Input
                  id="chiefComplaint"
                  value={formData.chiefComplaint}
                  onChange={(e) => set('chiefComplaint', e.target.value)}
                  placeholder="e.g., Chest pain, difficulty breathing"
                />
              </div>
              <div>
                <Label htmlFor="consciousness">Overall Consciousness (scene)</Label>
                <Select
                  value={formData.consciousness}
                  onValueChange={(v) => set('consciousness', v)}
                >
                  <SelectTrigger id="consciousness">
                    <SelectValue placeholder="Select consciousness level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Alert and responsive">Alert and responsive</SelectItem>
                    <SelectItem value="Confused / disoriented">Confused / disoriented</SelectItem>
                    <SelectItem value="Responds to voice">Responds to voice</SelectItem>
                    <SelectItem value="Responds to pain only">Responds to pain only</SelectItem>
                    <SelectItem value="Unconscious">Unconscious</SelectItem>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="breathing">Breathing Status</Label>
                <Select
                  value={formData.breathing}
                  onValueChange={(v) => set('breathing', v)}
                >
                  <SelectTrigger id="breathing">
                    <SelectValue placeholder="Select breathing status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Difficulty breathing">Difficulty breathing</SelectItem>
                    <SelectItem value="Not breathing">Not breathing</SelectItem>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="medicalHistory">Known Medical Conditions</Label>
                <Input
                  id="medicalHistory"
                  value={formData.medicalHistory}
                  onChange={(e) => set('medicalHistory', e.target.value)}
                  placeholder="e.g., Diabetes, Hypertension"
                />
              </div>
              <div>
                <Label htmlFor="allergies">Known Allergies</Label>
                <Input
                  id="allergies"
                  value={formData.allergies}
                  onChange={(e) => set('allergies', e.target.value)}
                  placeholder="e.g., Penicillin, Latex"
                />
              </div>
              <div>
                <Label htmlFor="medications">Current Medications</Label>
                <Input
                  id="medications"
                  value={formData.medications}
                  onChange={(e) => set('medications', e.target.value)}
                  placeholder="e.g., Insulin, Blood pressure medication"
                />
              </div>
            </div>
          </div>

          {/* ── Additional Notes ── */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-600" />
              Additional Notes & Instructions
            </h3>
            <div>
              <Label htmlFor="additionalNotes">Additional Notes</Label>
              <Textarea
                id="additionalNotes"
                value={formData.additionalNotes}
                onChange={(e) => set('additionalNotes', e.target.value)}
                placeholder="Any additional information, special instructions, or scene safety concerns..."
                rows={3}
                className="resize-none"
              />
            </div>
          </div>

          {/* ── Action Buttons ── */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-red-600 hover:bg-red-700">
              <Plus className="h-4 w-4 mr-2" />
              Log Emergency Call
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
