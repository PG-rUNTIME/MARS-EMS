import { useState, useEffect } from 'react';
import { Phone, User, MapPin, FileText, Plus, CreditCard, ArrowRightLeft } from 'lucide-react';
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

interface NewTransferFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (transfer: any) => void;
}

export function NewTransferForm({ open, onClose, onSubmit }: NewTransferFormProps) {
  const [medicalAidProviders, setMedicalAidProviders] = useState<MedicalAidProvider[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  useEffect(() => {
    if (open) {
      getMedicalAidProviders().then(setMedicalAidProviders).catch(() => {});
      getHospitals().then(setHospitals).catch(() => {});
    }
  }, [open]);

  const providerOptions: SelectOption[] = medicalAidProviders.map((p) => ({ value: p.id, label: p.name }));
  const hospitalOptions: SelectOption[] = hospitals.map((h) => ({
    value: h.id,
    label: `${h.name}${h.city ? ` — ${h.city}` : ''}`,
  }));

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    // Caller
    callerName: '',
    callerPhone: '',
    callerRelationship: '',
    callerAnonymous: false,
    callerPhoneUnavailableReason: '',

    // Patient
    patientName: '',
    patientAge: '',
    patientGender: '',

    // Payment
    paymentMethod: '',
    medicalAidProviderId: '',
    medicalAidMembership: '',
    subscriptionNote: '',

    // Transfer details
    transferFromHospitalId: '',
    transferToHospitalId: '',
    transferType: '',            // straight | diagnostic | other
    bookingDatetime: '',
    bookingConfirmed: false,
    bookingConfirmedBy: '',

    // Medical summary
    priority: 'low' as 'critical' | 'urgent' | 'medium' | 'low',
    description: '',
    additionalNotes: '',
  });

  const set = (field: string, value: any) =>
    setFormData((prev) => ({ ...prev, [field]: value }));
  const clearError = (field: string) =>
    setFormErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};

    if (!formData.callerAnonymous && !formData.callerName.trim()) {
      errors.callerName = 'Caller name is required';
    }
    if (!formData.callerAnonymous && !formData.callerPhone.trim()) {
      errors.callerPhone = 'Caller phone is required';
    }
    if (formData.callerAnonymous && !formData.callerPhone.trim() && !formData.callerPhoneUnavailableReason.trim()) {
      errors.callerPhoneUnavailableReason = 'Please provide a reason the phone number is unavailable';
    }
    if (!formData.transferFromHospitalId) errors.transferFromHospitalId = 'Transfer from facility is required';
    if (!formData.transferToHospitalId) errors.transferToHospitalId = 'Transfer to facility is required';
    if (!formData.transferType) errors.transferType = 'Transfer type is required';
    if (!formData.paymentMethod) errors.paymentMethod = 'Payment method is required';
    if (formData.paymentMethod === 'medical_aid' && !formData.medicalAidProviderId) {
      errors.medicalAidProviderId = 'Medical aid provider is required';
    }
    if (!formData.description.trim()) errors.description = 'Clinical summary is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    const resolvedCallerName = formData.callerAnonymous
      ? (formData.callerName.trim() || 'Bystander')
      : formData.callerName.trim();

    const fromHospital = hospitals.find((h) => h.id === formData.transferFromHospitalId);
    const toHospital = hospitals.find((h) => h.id === formData.transferToHospitalId);

    const transfer = {
      type: 'Patient Transfer',
      incidentCategory: 'transfer',
      priority: formData.priority,
      caller: {
        name: resolvedCallerName,
        phone: formData.callerPhone,
        relationship: formData.callerRelationship || undefined,
      },
      callerAnonymous: formData.callerAnonymous,
      callerPhoneUnavailableReason: formData.callerPhoneUnavailableReason || undefined,
      location: {
        address: fromHospital?.address || fromHospital?.name || '',
      },
      patientInfo: {
        name: formData.patientName || undefined,
        age: formData.patientAge ? parseInt(formData.patientAge) : undefined,
        gender: formData.patientGender || undefined,
        membership: formData.medicalAidMembership || undefined,
      },
      paymentMethod: formData.paymentMethod,
      medicalAidProviderId: formData.medicalAidProviderId || undefined,
      medicalAidMembership: formData.medicalAidMembership || undefined,
      transferFromHospitalId: formData.transferFromHospitalId,
      transferFromHospitalName: fromHospital?.name,
      transferToHospitalId: formData.transferToHospitalId,
      transferToHospitalName: toHospital?.name,
      transferType: formData.transferType,
      bookingDatetime: formData.bookingDatetime || undefined,
      bookingConfirmed: formData.bookingConfirmed,
      bookingConfirmedBy: formData.bookingConfirmedBy || undefined,
      description: formData.description,
      notes: formData.additionalNotes || '',
    };

    onSubmit(transfer);
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setFormData({
      callerName: '', callerPhone: '', callerRelationship: '',
      callerAnonymous: false, callerPhoneUnavailableReason: '',
      patientName: '', patientAge: '', patientGender: '',
      paymentMethod: '', medicalAidProviderId: '', medicalAidMembership: '', subscriptionNote: '',
      transferFromHospitalId: '', transferToHospitalId: '', transferType: '',
      bookingDatetime: '', bookingConfirmed: false, bookingConfirmedBy: '',
      priority: 'low', description: '', additionalNotes: '',
    });
    setFormErrors({});
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <div className="h-10 w-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <ArrowRightLeft className="h-5 w-5 text-white" />
            </div>
            New Patient Transfer
          </DialogTitle>
          <DialogDescription>
            Log a patient transfer request. All fields marked * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">

          {/* ── Caller Information ── */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Phone className="h-5 w-5 text-blue-600" />
              Caller Information
            </h3>

            <div className="flex items-center gap-2 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <Checkbox
                id="tf-callerAnonymous"
                checked={formData.callerAnonymous}
                onCheckedChange={(checked) => {
                  set('callerAnonymous', !!checked);
                  if (checked) { set('callerName', 'Bystander'); clearError('callerName'); }
                  else { set('callerName', ''); }
                  clearError('callerPhone');
                  clearError('callerPhoneUnavailableReason');
                }}
              />
              <Label htmlFor="tf-callerAnonymous" className="font-medium cursor-pointer">
                Anonymous / Bystander call
              </Label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Caller Name *</Label>
                <Input
                  value={formData.callerName}
                  onChange={(e) => { set('callerName', e.target.value); clearError('callerName'); }}
                  placeholder={formData.callerAnonymous ? 'Bystander' : 'Full name'}
                  disabled={formData.callerAnonymous}
                  className={formErrors.callerName ? 'border-red-500' : ''}
                />
                {formErrors.callerName && <p className="text-sm text-red-500 mt-1">{formErrors.callerName}</p>}
              </div>
              <div>
                <Label>Caller Phone {formData.callerAnonymous ? '(if available)' : '*'}</Label>
                <Input
                  type="tel"
                  value={formData.callerPhone}
                  onChange={(e) => { set('callerPhone', e.target.value); clearError('callerPhone'); clearError('callerPhoneUnavailableReason'); }}
                  placeholder="+263 77 123 4567"
                  className={formErrors.callerPhone ? 'border-red-500' : ''}
                />
                {formErrors.callerPhone && <p className="text-sm text-red-500 mt-1">{formErrors.callerPhone}</p>}
              </div>
              {formData.callerAnonymous && !formData.callerPhone && (
                <div className="md:col-span-2">
                  <Label>Reason phone unavailable *</Label>
                  <Input
                    value={formData.callerPhoneUnavailableReason}
                    onChange={(e) => { set('callerPhoneUnavailableReason', e.target.value); clearError('callerPhoneUnavailableReason'); }}
                    placeholder="e.g., Hospital reception, refused to provide"
                    className={formErrors.callerPhoneUnavailableReason ? 'border-red-500' : ''}
                  />
                  {formErrors.callerPhoneUnavailableReason && <p className="text-sm text-red-500 mt-1">{formErrors.callerPhoneUnavailableReason}</p>}
                </div>
              )}
              <div>
                <Label>Relationship to Patient</Label>
                <Input
                  value={formData.callerRelationship}
                  onChange={(e) => set('callerRelationship', e.target.value)}
                  placeholder="e.g., Attending clinician, family, ward nurse"
                />
              </div>
            </div>
          </div>

          {/* ── Patient Information ── */}
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-purple-600" />
              Patient Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Patient Name</Label>
                <Input
                  value={formData.patientName}
                  onChange={(e) => set('patientName', e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div>
                <Label>Age</Label>
                <Input
                  type="number"
                  value={formData.patientAge}
                  onChange={(e) => set('patientAge', e.target.value)}
                  placeholder="Age in years"
                  min="0" max="150"
                />
              </div>
              <div>
                <Label>Gender</Label>
                <Select value={formData.patientGender} onValueChange={(v) => set('patientGender', v)}>
                  <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Unknown">Unknown</SelectItem>
                  </SelectContent>
                </Select>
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
                      searchPlaceholder="Search providers..."
                      hasError={!!formErrors.medicalAidProviderId}
                    />
                    {formErrors.medicalAidProviderId && <p className="text-sm text-red-500 mt-1">{formErrors.medicalAidProviderId}</p>}
                  </div>
                  <div>
                    <Label>Membership Number (optional)</Label>
                    <Input
                      value={formData.medicalAidMembership}
                      onChange={(e) => set('medicalAidMembership', e.target.value)}
                      placeholder="e.g., 123456789"
                    />
                  </div>
                </>
              )}

              {formData.paymentMethod === 'cash' && (
                <div className="md:col-span-2">
                  <Badge className="bg-yellow-100 text-yellow-800 border border-yellow-300 px-3 py-1 text-sm">
                    Cash-paying patient
                  </Badge>
                </div>
              )}

              {formData.paymentMethod === 'subscription' && (
                <div className="md:col-span-2">
                  <Label>Subscription / Other — details</Label>
                  <Input
                    value={formData.subscriptionNote}
                    onChange={(e) => set('subscriptionNote', e.target.value)}
                    placeholder="e.g., MARS Corporate, EAP programme"
                  />
                </div>
              )}
            </div>
          </div>

          {/* ── Transfer Details ── */}
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-blue-600" />
              Transfer Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Transfer From (facility) *</Label>
                <SearchableSelect
                  options={hospitalOptions}
                  value={formData.transferFromHospitalId}
                  onChange={(v) => { set('transferFromHospitalId', v); clearError('transferFromHospitalId'); }}
                  placeholder="Select origin facility..."
                  searchPlaceholder="Search hospitals..."
                  hasError={!!formErrors.transferFromHospitalId}
                />
                {formErrors.transferFromHospitalId && <p className="text-sm text-red-500 mt-1">{formErrors.transferFromHospitalId}</p>}
              </div>
              <div>
                <Label>Transfer To (facility) *</Label>
                <SearchableSelect
                  options={hospitalOptions}
                  value={formData.transferToHospitalId}
                  onChange={(v) => { set('transferToHospitalId', v); clearError('transferToHospitalId'); }}
                  placeholder="Select destination facility..."
                  searchPlaceholder="Search hospitals..."
                  hasError={!!formErrors.transferToHospitalId}
                />
                {formErrors.transferToHospitalId && <p className="text-sm text-red-500 mt-1">{formErrors.transferToHospitalId}</p>}
              </div>
              <div>
                <Label>Transfer Type *</Label>
                <Select
                  value={formData.transferType}
                  onValueChange={(v) => { set('transferType', v); clearError('transferType'); }}
                >
                  <SelectTrigger className={formErrors.transferType ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="straight">Straight Transfer</SelectItem>
                    <SelectItem value="diagnostic">Diagnostic Transfer (return trip)</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.transferType && <p className="text-sm text-red-500 mt-1">{formErrors.transferType}</p>}
              </div>
              <div>
                <Label>Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(v: any) => set('priority', v)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">CRITICAL</SelectItem>
                    <SelectItem value="urgent">URGENT</SelectItem>
                    <SelectItem value="medium">MEDIUM</SelectItem>
                    <SelectItem value="low">LOW</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="bookingDatetime">Booking Date & Time</Label>
                <Input
                  id="bookingDatetime"
                  type="datetime-local"
                  value={formData.bookingDatetime}
                  onChange={(e) => set('bookingDatetime', e.target.value)}
                />
              </div>
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <Label htmlFor="bookingConfirmedBy">Confirmed By</Label>
                  <Input
                    id="bookingConfirmedBy"
                    value={formData.bookingConfirmedBy}
                    onChange={(e) => set('bookingConfirmedBy', e.target.value)}
                    placeholder="Name of confirming clinician"
                  />
                </div>
                <div className="flex items-center gap-2 pb-2">
                  <Checkbox
                    id="bookingConfirmed"
                    checked={formData.bookingConfirmed}
                    onCheckedChange={(c) => set('bookingConfirmed', !!c)}
                  />
                  <Label htmlFor="bookingConfirmed" className="cursor-pointer text-sm">Confirmed</Label>
                </div>
              </div>
            </div>
          </div>

          {/* ── Clinical Summary ── */}
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-green-600" />
              Clinical Summary
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="tf-description">Clinical summary / reason for transfer *</Label>
                <Textarea
                  id="tf-description"
                  value={formData.description}
                  onChange={(e) => { set('description', e.target.value); clearError('description'); }}
                  placeholder="Patient condition, reason for transfer, special requirements..."
                  rows={4}
                  className={`resize-none${formErrors.description ? ' border-red-500' : ''}`}
                />
                {formErrors.description && <p className="text-sm text-red-500 mt-1">{formErrors.description}</p>}
              </div>
              <div>
                <Label htmlFor="tf-additionalNotes">Additional Notes</Label>
                <Textarea
                  id="tf-additionalNotes"
                  value={formData.additionalNotes}
                  onChange={(e) => set('additionalNotes', e.target.value)}
                  placeholder="Equipment needs, escort requirements, contact numbers..."
                  rows={2}
                  className="resize-none"
                />
              </div>
            </div>
          </div>

          {/* ── Action Buttons ── */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Log Transfer Request
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
