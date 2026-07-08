import { useState } from 'react';
import { Search, MapPin, Activity, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { useAppState } from '@/app/contexts/AppStateContext';
import { useRole } from '@/app/contexts/RoleContext';
import { createClaim } from '@/app/services/claims';
import type { Incident } from '@/app/utils/mockData';

interface ClaimIntakeFormIntegratedProps {
  onCreated?: () => void;
}

const PROVIDER_MAP = {
  'Health 263': 'health263',
  Ecosure: 'ecosure',
  Corporate: 'corporate',
  'Self-Pay': 'self_pay',
} as const;

type ProviderLabel = keyof typeof PROVIDER_MAP;

export function ClaimIntakeFormIntegrated({ onCreated }: ClaimIntakeFormIntegratedProps) {
  const { incidents, getPCRForIncident } = useAppState();
  const { currentUser } = useRole();
  const [incidentSearch, setIncidentSearch] = useState('');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [patientName, setPatientName] = useState('');
  const [membershipNumber, setMembershipNumber] = useState('');
  const [provider, setProvider] = useState<ProviderLabel>('Health 263');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredIncidents = incidents.filter((incident) =>
    incident.id.toLowerCase().includes(incidentSearch.toLowerCase()) ||
    incident.type.toLowerCase().includes(incidentSearch.toLowerCase()) ||
    incident.location.address.toLowerCase().includes(incidentSearch.toLowerCase()) ||
    (incident.patientInfo.name && incident.patientInfo.name.toLowerCase().includes(incidentSearch.toLowerCase()))
  ).sort((a, b) => {
    const aPCR = getPCRForIncident(a.id);
    const bPCR = getPCRForIncident(b.id);
    if (aPCR && !bPCR) return -1;
    if (!aPCR && bPCR) return 1;
    return 0;
  });

  const handleIncidentSelect = (incident: Incident) => {
    setSelectedIncident(incident);
    setIncidentSearch('');
    const pcr = getPCRForIncident(incident.id);
    if (pcr) {
      setPatientName(pcr.patientName || incident.patientInfo.name || '');
      setMembershipNumber(pcr.membership || incident.patientInfo.membership || '');
    } else {
      setPatientName(incident.patientInfo.name || '');
      setMembershipNumber(incident.patientInfo.membership || '');
    }
  };

  const resetForm = () => {
    setSelectedIncident(null);
    setIncidentSearch('');
    setPatientName('');
    setMembershipNumber('');
    setProvider('Health 263');
    setAmount('');
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident && !patientName.trim()) {
      toast.error('Select an incident or enter a patient name');
      return;
    }

    setIsSubmitting(true);
    try {
      await createClaim({
        incidentId: selectedIncident?.id,
        patientName: patientName.trim(),
        membershipNumber: membershipNumber.trim() || undefined,
        provider: PROVIDER_MAP[provider],
        amount: amount ? parseFloat(amount) : undefined,
        notes: notes.trim() || undefined,
      });
      toast.success('Claim created successfully');
      resetForm();
      onCreated?.();
    } catch {
      toast.error('Failed to create claim');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>New claim intake</CardTitle>
        <CardDescription>
          Create a claim from a completed incident or enter details manually. Logged in as {currentUser?.name}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label>Incident / ticket</Label>
            {selectedIncident ? (
              <div className="border rounded-lg p-3 bg-blue-50 border-blue-200">
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{selectedIncident.id}</p>
                      <Badge variant="outline" className="text-xs">
                        {selectedIncident.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-700">
                      <Activity className="h-3 w-3 inline mr-1" />
                      {selectedIncident.type}
                    </p>
                    <p className="text-sm text-gray-600">
                      <MapPin className="h-3 w-3 inline mr-1" />
                      {selectedIncident.location.address}
                    </p>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedIncident(null)}>
                    Change
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    value={incidentSearch}
                    onChange={(e) => setIncidentSearch(e.target.value)}
                    placeholder="Search by incident ID, type, location, or patient..."
                    className="pl-9"
                  />
                </div>
                {incidentSearch && filteredIncidents.length > 0 && (
                  <div className="border rounded-lg max-h-64 overflow-y-auto bg-white shadow-lg">
                    {filteredIncidents.slice(0, 10).map((incident) => (
                      <button
                        key={incident.id}
                        type="button"
                        onClick={() => handleIncidentSelect(incident)}
                        className="w-full text-left p-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm">{incident.id}</p>
                            <Badge variant="outline" className="text-xs">
                              {incident.status.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-700">{incident.type}</p>
                          <p className="text-xs text-gray-600">{incident.location.address}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="patientName">Patient name</Label>
              <Input id="patientName" value={patientName} onChange={(e) => setPatientName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="membershipNumber">Membership number</Label>
              <Input id="membershipNumber" value={membershipNumber} onChange={(e) => setMembershipNumber(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="provider">Provider</Label>
              <Select value={provider} onValueChange={(value: ProviderLabel) => setProvider(value)}>
                <SelectTrigger id="provider">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Health 263">Health 263</SelectItem>
                  <SelectItem value="Ecosure">Ecosure</SelectItem>
                  <SelectItem value="Corporate">Corporate</SelectItem>
                  <SelectItem value="Self-Pay">Self-Pay</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (USD)</Label>
              <Input id="amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={resetForm}>Reset</Button>
            <Button type="submit" disabled={isSubmitting} className="bg-red-600 hover:bg-red-700 gap-2">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create claim
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
