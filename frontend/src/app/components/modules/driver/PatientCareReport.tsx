import { useState } from 'react';
import { X, User, Activity, Pill, Save, AlertCircle, Clock } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import type { Incident } from '@/app/utils/mockData';
import { useAppState } from '@/app/contexts/AppStateContext';
import { checkVital, type VitalType } from '@/app/utils/clinicalRanges';

function VitalWarning({ type, rawValue }: { type: VitalType; rawValue: string }) {
  const num = parseFloat(rawValue.replace(/[^\d.]/g, ''));
  if (!rawValue || isNaN(num)) return null;
  const result = checkVital(type, num);
  if (result.status === 'normal') return null;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full mt-1 inline-block ${
      result.status === 'critical'
        ? 'bg-red-100 text-red-700'
        : 'bg-yellow-100 text-yellow-700'
    }`}>
      {result.message}
    </span>
  );
}

interface PatientCareReportProps {
  incident: Incident;
  ambulanceId: string;
  driverName: string;
  onClose: () => void;
  onSave: () => void;
}

export function PatientCareReport({ 
  incident, 
  ambulanceId, 
  driverName, 
  onClose, 
  onSave 
}: PatientCareReportProps) {
  const { submitPCR } = useAppState();
  // Patient Details
  const [patientName, setPatientName] = useState(incident.patientInfo?.name || '');
  const [patientAge, setPatientAge] = useState(incident.patientInfo?.age?.toString() || '');
  const [patientGender, setPatientGender] = useState(incident.patientInfo?.gender || '');
  const [patientId, setPatientId] = useState('');
  const [membership, setMembership] = useState(incident.patientInfo?.membership || '');

  // Patient Condition
  const [consciousness, setConsciousness] = useState<'alert' | 'verbal' | 'pain' | 'unresponsive'>('alert');
  const [visibleInjuries, setVisibleInjuries] = useState('');
  const [observations, setObservations] = useState('');

  // Vitals
  const [bloodPressure, setBloodPressure] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [respiratoryRate, setRespiratoryRate] = useState('');
  const [oxygenSaturation, setOxygenSaturation] = useState('');
  const [temperature, setTemperature] = useState('');
  const [glucoseLevel, setGlucoseLevel] = useState('');

  // Care Provided
  const [interventions, setInterventions] = useState<string[]>([]);
  const [medicationsGiven, setMedicationsGiven] = useState('');
  const [stabilizationActions, setStabilizationActions] = useState('');
  const [transportNotes, setTransportNotes] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [patientNameError, setPatientNameError] = useState('');

  const availableInterventions = [
    'Oxygen therapy',
    'CPR',
    'Defibrillation',
    'IV access',
    'Cervical collar',
    'Spinal immobilization',
    'Wound dressing',
    'Hemorrhage control',
    'Splinting',
    'Airway management',
    'Assisted ventilation',
    'Blood glucose monitoring'
  ];

  const toggleIntervention = (intervention: string) => {
    setInterventions(prev => 
      prev.includes(intervention)
        ? prev.filter(i => i !== intervention)
        : [...prev, intervention]
    );
  };

  const handleSave = () => {
    if (!patientName.trim()) {
      setPatientNameError('Patient name is required');
      return;
    }
    setPatientNameError('');

    setIsSaving(true);

    // Submit PCR to shared state — marks incident completed and makes data available to claims
    submitPCR({
      incidentId: incident.id,
      patientName,
      patientAge,
      patientGender,
      membership,
      consciousness,
      visibleInjuries,
      observations,
      vitals: {
        bloodPressure,
        heartRate,
        respiratoryRate,
        oxygenSaturation,
        temperature,
        glucoseLevel,
      },
      interventions,
      medicationsGiven,
      transportNotes,
      ambulanceId,
      driverName,
      submittedAt: new Date().toISOString(),
    });

    setIsSaving(false);
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      {/* Header */}
      <div className="bg-green-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Patient Care Report</h1>
            <p className="text-xs opacity-90">{incident.id} • {ambulanceId}</p>
          </div>
          <button onClick={onClose} className="p-2">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 pb-24">
        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold">Complete all relevant sections</p>
              <p className="text-xs mt-1">This report will be used for medical handover and billing</p>
            </div>
          </div>
        </div>

        {/* Section A: Patient Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              Patient Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="patientName" className="text-sm font-medium">Full Name *</Label>
              <Input
                id="patientName"
                value={patientName}
                onChange={(e) => { setPatientName(e.target.value); setPatientNameError(''); }}
                placeholder="Enter patient name"
                className={`mt-1 h-12 text-base${patientNameError ? ' border-red-500' : ''}`}
              />
              {patientNameError && <p className="text-sm text-red-500 mt-1">{patientNameError}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="patientAge" className="text-sm font-medium">Age</Label>
                <Input
                  id="patientAge"
                  type="number"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  placeholder="Age"
                  className="mt-1 h-12 text-base"
                />
              </div>
              <div>
                <Label htmlFor="patientGender" className="text-sm font-medium">Gender</Label>
                <Select value={patientGender} onValueChange={setPatientGender}>
                  <SelectTrigger className="mt-1 h-12">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="patientId" className="text-sm font-medium">ID Number (optional)</Label>
              <Input
                id="patientId"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder="National ID or passport"
                className="mt-1 h-12 text-base"
              />
            </div>

            <div>
              <Label htmlFor="membership" className="text-sm font-medium">Medical Aid / Membership</Label>
              <Input
                id="membership"
                value={membership}
                onChange={(e) => setMembership(e.target.value)}
                placeholder="Health 263 - 123456789"
                className="mt-1 h-12 text-base"
              />
            </div>
          </CardContent>
        </Card>

        {/* Section B: Patient Condition on Arrival */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-5 w-5 text-orange-600" />
              Condition on Arrival
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-sm font-medium mb-2 block">Consciousness Level (AVPU) *</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'alert', label: 'Alert', color: 'bg-green-600' },
                  { value: 'verbal', label: 'Verbal', color: 'bg-yellow-500' },
                  { value: 'pain', label: 'Pain', color: 'bg-orange-500' },
                  { value: 'unresponsive', label: 'Unresponsive', color: 'bg-red-600' }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setConsciousness(option.value as any)}
                    className={`p-3 rounded-lg border-2 font-semibold transition-all ${
                      consciousness === option.value
                        ? `${option.color} text-white border-transparent`
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="visibleInjuries" className="text-sm font-medium">Visible Injuries</Label>
              <Textarea
                id="visibleInjuries"
                value={visibleInjuries}
                onChange={(e) => setVisibleInjuries(e.target.value)}
                placeholder="Describe any visible injuries, wounds, or trauma..."
                className="mt-1 min-h-20 text-base"
              />
            </div>

            <div>
              <Label htmlFor="observations" className="text-sm font-medium">Initial Assessment & Observations</Label>
              <Textarea
                id="observations"
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="General condition, patient complaints, environmental factors..."
                className="mt-1 min-h-20 text-base"
              />
            </div>
          </CardContent>
        </Card>

        {/* Section B2: Vital Signs */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-5 w-5 text-purple-600" />
              Vital Signs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="bloodPressure" className="text-sm font-medium">Blood Pressure</Label>
                <Input
                  id="bloodPressure"
                  value={bloodPressure}
                  onChange={(e) => setBloodPressure(e.target.value)}
                  placeholder="120/80"
                  className="mt-1 h-12 text-base"
                />
                <VitalWarning type="bpSystolic" rawValue={bloodPressure.split('/')[0] ?? ''} />
              </div>
              <div>
                <Label htmlFor="heartRate" className="text-sm font-medium">Heart Rate</Label>
                <Input
                  id="heartRate"
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  placeholder="75 bpm"
                  className="mt-1 h-12 text-base"
                />
                <VitalWarning type="heartRate" rawValue={heartRate} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="respiratoryRate" className="text-sm font-medium">Respiratory Rate</Label>
                <Input
                  id="respiratoryRate"
                  value={respiratoryRate}
                  onChange={(e) => setRespiratoryRate(e.target.value)}
                  placeholder="16/min"
                  className="mt-1 h-12 text-base"
                />
                <VitalWarning type="respiratoryRate" rawValue={respiratoryRate} />
              </div>
              <div>
                <Label htmlFor="oxygenSaturation" className="text-sm font-medium">O₂ Saturation</Label>
                <Input
                  id="oxygenSaturation"
                  value={oxygenSaturation}
                  onChange={(e) => setOxygenSaturation(e.target.value)}
                  placeholder="98%"
                  className="mt-1 h-12 text-base"
                />
                <VitalWarning type="spo2" rawValue={oxygenSaturation} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="temperature" className="text-sm font-medium">Temperature</Label>
                <Input
                  id="temperature"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  placeholder="37°C"
                  className="mt-1 h-12 text-base"
                />
                <VitalWarning type="temperature" rawValue={temperature} />
              </div>
              <div>
                <Label htmlFor="glucoseLevel" className="text-sm font-medium">Blood Glucose</Label>
                <Input
                  id="glucoseLevel"
                  value={glucoseLevel}
                  onChange={(e) => setGlucoseLevel(e.target.value)}
                  placeholder="5.5 mmol/L"
                  className="mt-1 h-12 text-base"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section C: Care Provided */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Pill className="h-5 w-5 text-indigo-600" />
              Care Provided
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Interventions Performed</Label>
              <div className="grid grid-cols-2 gap-2">
                {availableInterventions.map((intervention) => (
                  <button
                    key={intervention}
                    onClick={() => toggleIntervention(intervention)}
                    className={`p-3 rounded-lg border text-sm font-medium transition-all text-left ${
                      interventions.includes(intervention)
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-gray-300'
                    }`}
                  >
                    {intervention}
                  </button>
                ))}
              </div>
              {interventions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {interventions.map((int) => (
                    <Badge key={int} className="bg-indigo-600">
                      {int}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="medicationsGiven" className="text-sm font-medium">Medications Administered</Label>
              <Textarea
                id="medicationsGiven"
                value={medicationsGiven}
                onChange={(e) => setMedicationsGiven(e.target.value)}
                placeholder="List medications, dosage, route, and time administered..."
                className="mt-1 min-h-20 text-base"
              />
            </div>

            <div>
              <Label htmlFor="stabilizationActions" className="text-sm font-medium">Stabilization Actions</Label>
              <Textarea
                id="stabilizationActions"
                value={stabilizationActions}
                onChange={(e) => setStabilizationActions(e.target.value)}
                placeholder="Describe stabilization procedures and patient response..."
                className="mt-1 min-h-20 text-base"
              />
            </div>

            <div>
              <Label htmlFor="transportNotes" className="text-sm font-medium">Transport Notes</Label>
              <Textarea
                id="transportNotes"
                value={transportNotes}
                onChange={(e) => setTransportNotes(e.target.value)}
                placeholder="Patient condition during transport, any changes or incidents..."
                className="mt-1 min-h-20 text-base"
              />
            </div>
          </CardContent>
        </Card>

        {/* PCR Info Footer */}
        <Card className="bg-gray-50">
          <CardContent className="pt-4">
            <div className="text-xs text-gray-600 space-y-1">
              <p><strong>Recorded by:</strong> {driverName}</p>
              <p><strong>Ambulance:</strong> {ambulanceId}</p>
              <p><strong>Time:</strong> {new Date().toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 space-y-2">
        <Button
          onClick={handleSave}
          disabled={!patientName || isSaving}
          className="w-full h-14 text-base bg-green-600 hover:bg-green-700"
        >
          <Save className="mr-2 h-5 w-5" />
          {isSaving ? 'Saving...' : 'Save Patient Care Report'}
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
