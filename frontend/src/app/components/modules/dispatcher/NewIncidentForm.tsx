import { useState } from 'react';
import { X, Phone, User, MapPin, AlertTriangle, FileText, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';

interface NewIncidentFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (incident: any) => void;
}

export function NewIncidentForm({ open, onClose, onSubmit }: NewIncidentFormProps) {
  const [formErrors, setFormErrors] = useState<{
    callerName?: string;
    callerPhone?: string;
    incidentType?: string;
    description?: string;
    address?: string;
  }>({});

  const [formData, setFormData] = useState({
    // Caller Information
    callerName: '',
    callerPhone: '',
    callerRelationship: '',
    
    // Incident Details
    incidentType: '',
    priority: 'medium' as 'critical' | 'urgent' | 'medium' | 'low',
    description: '',
    
    // Location
    address: '',
    landmark: '',
    coordinates: '',
    
    // Patient Information (Optional)
    patientName: '',
    patientAge: '',
    patientGender: '',
    patientMembership: '',
    
    // Medical Information
    chiefComplaint: '',
    consciousness: '',
    breathing: '',
    medicalHistory: '',
    allergies: '',
    medications: '',
    
    // Additional Notes
    additionalNotes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const errors: typeof formErrors = {};
    if (!formData.callerName.trim()) errors.callerName = 'Caller name is required';
    if (!formData.callerPhone.trim()) errors.callerPhone = 'Caller phone is required';
    if (!formData.incidentType) errors.incidentType = 'Incident type is required';
    if (!formData.description.trim()) errors.description = 'Emergency call summary is required';
    if (!formData.address.trim()) errors.address = 'Address is required';
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    
    const newIncident = {
      id: `INC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
      callReceived: new Date().toISOString(),
      type: formData.incidentType,
      priority: formData.priority,
      status: 'new' as const,
      caller: {
        name: formData.callerName,
        phone: formData.callerPhone,
        relationship: formData.callerRelationship || undefined,
      },
      location: {
        address: formData.address,
        coordinates: formData.coordinates || undefined,
        landmark: formData.landmark || undefined,
      },
      patient: {
        name: formData.patientName || undefined,
        age: formData.patientAge ? parseInt(formData.patientAge) : undefined,
        gender: formData.patientGender || undefined,
        membership: formData.patientMembership || undefined,
      },
      emergencyCallSummary: formData.description,
      medicalInfo: {
        chiefComplaint: formData.chiefComplaint || undefined,
        consciousness: formData.consciousness || undefined,
        breathing: formData.breathing || undefined,
        medicalHistory: formData.medicalHistory || undefined,
        allergies: formData.allergies || undefined,
        medications: formData.medications || undefined,
      },
      timeline: [
        {
          timestamp: new Date().toLocaleTimeString('en-GB'),
          event: 'Emergency call received',
          user: 'Dispatcher',
        },
      ],
      notes: formData.additionalNotes || undefined,
    };

    onSubmit(newIncident);
    
    // Reset form
    setFormData({
      callerName: '',
      callerPhone: '',
      callerRelationship: '',
      incidentType: '',
      priority: 'medium',
      description: '',
      address: '',
      landmark: '',
      coordinates: '',
      patientName: '',
      patientAge: '',
      patientGender: '',
      patientMembership: '',
      chiefComplaint: '',
      consciousness: '',
      breathing: '',
      medicalHistory: '',
      allergies: '',
      medications: '',
      additionalNotes: '',
    });
    
    onClose();
  };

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
          {/* Caller Information */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Phone className="h-5 w-5 text-red-600" />
              Caller Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="callerName">Caller Name *</Label>
                <Input
                  id="callerName"
                  value={formData.callerName}
                  onChange={(e) => { setFormData({ ...formData, callerName: e.target.value }); setFormErrors(p => ({ ...p, callerName: undefined })); }}
                  placeholder="Full name of caller"
                  className={formErrors.callerName ? 'border-red-500' : ''}
                />
                {formErrors.callerName && <p className="text-sm text-red-500 mt-1">{formErrors.callerName}</p>}
              </div>
              <div>
                <Label htmlFor="callerPhone">Caller Phone *</Label>
                <Input
                  id="callerPhone"
                  type="tel"
                  value={formData.callerPhone}
                  onChange={(e) => { setFormData({ ...formData, callerPhone: e.target.value }); setFormErrors(p => ({ ...p, callerPhone: undefined })); }}
                  placeholder="+263 77 123 4567"
                  className={formErrors.callerPhone ? 'border-red-500' : ''}
                />
                {formErrors.callerPhone && <p className="text-sm text-red-500 mt-1">{formErrors.callerPhone}</p>}
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="callerRelationship">Relationship to Patient</Label>
                <Input
                  id="callerRelationship"
                  value={formData.callerRelationship}
                  onChange={(e) => setFormData({ ...formData, callerRelationship: e.target.value })}
                  placeholder="e.g., Family member, Witness, Self, Healthcare provider"
                />
              </div>
            </div>
          </div>

          {/* Emergency Details */}
          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Emergency Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="incidentType">Incident Type *</Label>
                <Select
                  value={formData.incidentType}
                  onValueChange={(value) => { setFormData({ ...formData, incidentType: value }); setFormErrors(p => ({ ...p, incidentType: undefined })); }}
                >
                  <SelectTrigger id="incidentType" className={formErrors.incidentType ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Select incident type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cardiac Arrest">Cardiac Arrest</SelectItem>
                    <SelectItem value="Respiratory Distress">Respiratory Distress</SelectItem>
                    <SelectItem value="Motor Vehicle Accident">Motor Vehicle Accident</SelectItem>
                    <SelectItem value="Fall/Trauma">Fall/Trauma</SelectItem>
                    <SelectItem value="Stroke">Stroke</SelectItem>
                    <SelectItem value="Seizure">Seizure</SelectItem>
                    <SelectItem value="Diabetic Emergency">Diabetic Emergency</SelectItem>
                    <SelectItem value="Overdose/Poisoning">Overdose/Poisoning</SelectItem>
                    <SelectItem value="Burn Injury">Burn Injury</SelectItem>
                    <SelectItem value="Obstetric Emergency">Obstetric Emergency</SelectItem>
                    <SelectItem value="Medical Emergency">Medical Emergency</SelectItem>
                    <SelectItem value="Patient Transfer">Patient Transfer</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {formErrors.incidentType && <p className="text-sm text-red-500 mt-1">{formErrors.incidentType}</p>}
              </div>
              <div>
                <Label htmlFor="priority">Priority Level *</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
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
                        LOW - Non-urgent transfer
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
                  onChange={(e) => { setFormData({ ...formData, description: e.target.value }); setFormErrors(p => ({ ...p, description: undefined })); }}
                  placeholder="Detailed description of what the caller reported - symptoms, circumstances, scene conditions..."
                  rows={4}
                  className={`resize-none${formErrors.description ? ' border-red-500' : ''}`}
                />
                {formErrors.description
                  ? <p className="text-sm text-red-500 mt-1">{formErrors.description}</p>
                  : <p className="text-xs text-gray-500 mt-1">Record exactly what the caller described about the emergency situation</p>
                }
              </div>
            </div>
          </div>

          {/* Location Information */}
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
                  onChange={(e) => { setFormData({ ...formData, address: e.target.value }); setFormErrors(p => ({ ...p, address: undefined })); }}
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
                  onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                  placeholder="e.g., Near Borrowdale Shopping Centre, Behind fuel station"
                />
              </div>
              <div>
                <Label htmlFor="coordinates">GPS Coordinates (if available)</Label>
                <Input
                  id="coordinates"
                  value={formData.coordinates}
                  onChange={(e) => setFormData({ ...formData, coordinates: e.target.value })}
                  placeholder="e.g., -17.8292, 31.0522"
                />
              </div>
            </div>
          </div>

          {/* Patient Information */}
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-purple-600" />
              Patient Information (if known)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="patientName">Patient Name</Label>
                <Input
                  id="patientName"
                  value={formData.patientName}
                  onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                  placeholder="Full name"
                />
              </div>
              <div>
                <Label htmlFor="patientAge">Age</Label>
                <Input
                  id="patientAge"
                  type="number"
                  value={formData.patientAge}
                  onChange={(e) => setFormData({ ...formData, patientAge: e.target.value })}
                  placeholder="Age in years"
                  min="0"
                  max="150"
                />
              </div>
              <div>
                <Label htmlFor="patientGender">Gender</Label>
                <Select
                  value={formData.patientGender}
                  onValueChange={(value) => setFormData({ ...formData, patientGender: value })}
                >
                  <SelectTrigger id="patientGender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="patientMembership">Medical Aid / Membership Number</Label>
                <Input
                  id="patientMembership"
                  value={formData.patientMembership}
                  onChange={(e) => setFormData({ ...formData, patientMembership: e.target.value })}
                  placeholder="e.g., Health 263 - 123456789"
                />
              </div>
            </div>
          </div>

          {/* Medical Information from Caller */}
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
                  onChange={(e) => setFormData({ ...formData, chiefComplaint: e.target.value })}
                  placeholder="e.g., Chest pain, difficulty breathing"
                />
              </div>
              <div>
                <Label htmlFor="consciousness">Level of Consciousness</Label>
                <Select
                  value={formData.consciousness}
                  onValueChange={(value) => setFormData({ ...formData, consciousness: value })}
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
                  onValueChange={(value) => setFormData({ ...formData, breathing: value })}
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
                  onChange={(e) => setFormData({ ...formData, medicalHistory: e.target.value })}
                  placeholder="e.g., Diabetes, Hypertension"
                />
              </div>
              <div>
                <Label htmlFor="allergies">Known Allergies</Label>
                <Input
                  id="allergies"
                  value={formData.allergies}
                  onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                  placeholder="e.g., Penicillin, Latex"
                />
              </div>
              <div>
                <Label htmlFor="medications">Current Medications</Label>
                <Input
                  id="medications"
                  value={formData.medications}
                  onChange={(e) => setFormData({ ...formData, medications: e.target.value })}
                  placeholder="e.g., Insulin, Blood pressure medication"
                />
              </div>
            </div>
          </div>

          {/* Additional Notes */}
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
                onChange={(e) => setFormData({ ...formData, additionalNotes: e.target.value })}
                placeholder="Any additional information, special instructions, or scene safety concerns..."
                rows={3}
                className="resize-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-red-600 hover:bg-red-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Log Emergency Call
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}