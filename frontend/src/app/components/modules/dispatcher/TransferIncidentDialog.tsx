import { useState } from 'react';
import { Send, Building2, AlertTriangle, CheckCircle2, MapPin, Clock, TrendingUp, Users } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent } from '@/app/components/ui/card';
import type { TenantAvailabilityStatus, IncidentTransferRequest, TransferRequestPayload } from '@/app/types/tenantRelationships';

interface Incident {
  id: string;
  type: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  location: string;
  coordinates: { lat: number; lng: number };
  timeCreated: string;
  patientSummary?: string;
}

interface TransferIncidentDialogProps {
  open: boolean;
  onClose: () => void;
  incident: Incident | null;
  onTransfer: (transferData: Partial<IncidentTransferRequest>) => void;
}

// Mock eligible tenants with availability
const eligibleTenants: TenantAvailabilityStatus[] = [
  {
    tenantId: 'SWIFT-001',
    tenantName: 'SwiftResponse Kenya',
    availability: 'available',
    availableUnits: 8,
    totalUnits: 12,
    averageResponseTime: '12 min',
    lastUpdated: '2 minutes ago',
  },
  {
    tenantId: 'RAPID-001',
    tenantName: 'RapidMed Nigeria',
    availability: 'limited',
    availableUnits: 2,
    totalUnits: 15,
    averageResponseTime: '18 min',
    lastUpdated: '5 minutes ago',
  },
  {
    tenantId: 'LIFE-001',
    tenantName: 'LifeCare South Africa',
    availability: 'unavailable',
    availableUnits: 0,
    totalUnits: 8,
    averageResponseTime: 'N/A',
    lastUpdated: '1 hour ago',
  },
];

export function TransferIncidentDialog({ open, onClose, incident, onTransfer }: TransferIncidentDialogProps) {
  const [selectedTenant, setSelectedTenant] = useState<string | null>(null);
  const [patientSummary, setPatientSummary] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);

  if (!incident) return null;

  const handleInitiateTransfer = () => {
    if (!selectedTenant) return;
    
    const tenant = eligibleTenants.find(t => t.tenantId === selectedTenant);
    if (!tenant) return;

    const transferPayload: TransferRequestPayload = {
      incidentId: incident.id,
      incidentType: incident.type,
      priority: incident.priority,
      location: {
        address: incident.location,
        coordinates: incident.coordinates,
      },
      timeCreated: incident.timeCreated,
      patientSummary: patientSummary,
    };

    const transferRequest: Partial<IncidentTransferRequest> = {
      originTenantId: 'MARS-001',
      originTenantName: 'MARS EMS Zimbabwe',
      receivingTenantId: tenant.tenantId,
      receivingTenantName: tenant.tenantName,
      payload: transferPayload,
      status: 'pending',
      requestedAt: new Date().toISOString(),
      requestedBy: 'DISP-001',
      requestedByName: 'Michael Banda',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
    };

    onTransfer(transferRequest);
    
    // Reset
    setSelectedTenant(null);
    setPatientSummary('');
    setShowConfirmation(false);
  };

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case 'available':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'limited':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'unavailable':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-600 text-white';
      case 'high':
        return 'bg-orange-600 text-white';
      case 'medium':
        return 'bg-yellow-600 text-white';
      case 'low':
        return 'bg-blue-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  };

  if (showConfirmation) {
    const selectedTenantData = eligibleTenants.find(t => t.tenantId === selectedTenant);
    
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              Confirm Incident Transfer
            </DialogTitle>
            <DialogDescription>
              Please review the transfer details before confirming
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4">
            {/* Warning */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-orange-900">Transfer Confirmation Required</h4>
                  <p className="text-sm text-orange-700 mt-1">
                    This incident will be sent to {selectedTenantData?.tenantName}. They will have 30 minutes
                    to accept or decline the transfer request.
                  </p>
                </div>
              </div>
            </div>

            {/* Transfer Summary */}
            <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-xs text-gray-600">Incident</p>
                <p className="text-sm font-semibold">{incident.id} - {incident.type}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Receiving Organization</p>
                <p className="text-sm font-semibold">{selectedTenantData?.tenantName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Priority</p>
                <Badge className={getPriorityColor(incident.priority)}>
                  {incident.priority.toUpperCase()}
                </Badge>
              </div>
            </div>

            {/* Consent Statement */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-900">
                By confirming, you acknowledge that incident ownership will transfer to the receiving
                organization upon acceptance. You will retain read-only visibility of the incident status.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Go Back
            </Button>
            <Button
              onClick={handleInitiateTransfer}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <Send className="h-4 w-4 mr-2" />
              Confirm Transfer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-blue-600" />
            Transfer Incident to Partner Organization
          </DialogTitle>
          <DialogDescription>
            Select an eligible mutual-aid partner to handle this incident
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Incident Summary */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold mb-3">Incident Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-600">Incident ID</p>
                <p className="text-sm font-semibold">{incident.id}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Type</p>
                <p className="text-sm font-semibold">{incident.type}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Priority</p>
                <Badge className={getPriorityColor(incident.priority)}>
                  {incident.priority.toUpperCase()}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-gray-600">Location</p>
                <p className="text-sm font-semibold">{incident.location}</p>
              </div>
            </div>
          </div>

          {/* Patient Summary */}
          <div>
            <Label htmlFor="patientSummary">
              Patient Summary (Non-PII) *
            </Label>
            <Textarea
              id="patientSummary"
              value={patientSummary}
              onChange={(e) => setPatientSummary(e.target.value)}
              placeholder="e.g., Adult male, suspected cardiac event, conscious and breathing..."
              className="mt-1.5"
              rows={3}
            />
            <p className="text-xs text-gray-500 mt-1">
              Provide a high-level summary without personal identifiable information
            </p>
          </div>

          {/* Eligible Partner Organizations */}
          <div>
            <h3 className="font-semibold mb-3">Select Partner Organization</h3>
            <div className="space-y-3">
              {eligibleTenants.map((tenant) => (
                <Card
                  key={tenant.tenantId}
                  className={`cursor-pointer transition-all ${
                    selectedTenant === tenant.tenantId
                      ? 'border-blue-600 border-2 bg-blue-50'
                      : 'hover:border-gray-400'
                  } ${tenant.availability === 'unavailable' ? 'opacity-50' : ''}`}
                  onClick={() => {
                    if (tenant.availability !== 'unavailable') {
                      setSelectedTenant(tenant.tenantId);
                    }
                  }}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Building2 className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold">{tenant.tenantName}</h4>
                            <Badge className={getAvailabilityColor(tenant.availability)}>
                              {tenant.availability}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs text-gray-600">Available Units</p>
                                <p className="font-semibold">{tenant.availableUnits}/{tenant.totalUnits}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs text-gray-600">Avg Response</p>
                                <p className="font-semibold">{tenant.averageResponseTime}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4 text-gray-400" />
                              <div>
                                <p className="text-xs text-gray-600">Last Update</p>
                                <p className="font-semibold">{tenant.lastUpdated}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {selectedTenant === tenant.tenantId && (
                        <CheckCircle2 className="h-6 w-6 text-blue-600" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <MapPin className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900">Data Sharing Notice</h4>
                <p className="text-sm text-blue-700 mt-1">
                  Only essential incident information will be shared with the partner organization. Full
                  patient records, financial data, and inventory details remain confidential until transfer is accepted.
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => setShowConfirmation(true)}
            className="bg-blue-600 hover:bg-blue-700"
            disabled={!selectedTenant || !patientSummary}
          >
            <Send className="h-4 w-4 mr-2" />
            Initiate Transfer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
