import { useState } from 'react';
import { Building2, Send, MapPin, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Textarea } from '@/app/components/ui/textarea';
import type { TenantRelationship, IncidentPriority } from '@/app/types/tenantRelationships';

interface CreateRelationshipDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (relData: Partial<TenantRelationship>) => void;
}

// Mock available tenants
const availableTenants = [
  { id: 'MARS-001', name: 'MARS EMS Zimbabwe' },
  { id: 'SWIFT-001', name: 'SwiftResponse Kenya' },
  { id: 'LIFE-001', name: 'LifeCare South Africa' },
  { id: 'RAPID-001', name: 'RapidMed Nigeria' },
  { id: 'CITY-001', name: 'CityAmbulance Ghana' },
];

export function CreateRelationshipDialog({ open, onClose, onCreate }: CreateRelationshipDialogProps) {
  const [formData, setFormData] = useState({
    initiatorTenantId: '',
    recipientTenantId: '',
    incidentTransferAllowed: true,
    allowedPriorities: ['critical', 'high'] as IncidentPriority[],
    maxDistanceKm: 50,
    allowedRegions: '',
    maxTransfersPerDay: 10,
    notes: '',
  });

  const handleSubmit = () => {
    const initiatorTenant = availableTenants.find(t => t.id === formData.initiatorTenantId);
    const recipientTenant = availableTenants.find(t => t.id === formData.recipientTenantId);

    if (!initiatorTenant || !recipientTenant) return;

    const relationshipData: Partial<TenantRelationship> = {
      initiatorTenantId: formData.initiatorTenantId,
      initiatorTenantName: initiatorTenant.name,
      recipientTenantId: formData.recipientTenantId,
      recipientTenantName: recipientTenant.name,
      scope: {
        incidentTransferAllowed: formData.incidentTransferAllowed,
        allowedPriorities: formData.allowedPriorities,
        geographicConstraints: {
          maxDistanceKm: formData.maxDistanceKm,
          allowedRegions: formData.allowedRegions.split(',').map(r => r.trim()).filter(Boolean),
        },
        maxTransfersPerDay: formData.maxTransfersPerDay,
      },
      notes: formData.notes,
    };

    onCreate(relationshipData);
    
    // Reset form
    setFormData({
      initiatorTenantId: '',
      recipientTenantId: '',
      incidentTransferAllowed: true,
      allowedPriorities: ['critical', 'high'],
      maxDistanceKm: 50,
      allowedRegions: '',
      maxTransfersPerDay: 10,
      notes: '',
    });
  };

  const togglePriority = (priority: IncidentPriority) => {
    setFormData(prev => ({
      ...prev,
      allowedPriorities: prev.allowedPriorities.includes(priority)
        ? prev.allowedPriorities.filter(p => p !== priority)
        : [...prev.allowedPriorities, priority],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-blue-600" />
            Create Tenant Relationship
          </DialogTitle>
          <DialogDescription>
            Establish a mutual-aid partnership between two EMS organizations
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Information Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900">Mutual Aid Agreement</h4>
                <p className="text-sm text-blue-700 mt-1">
                  This relationship will require approval from the recipient organization before becoming active.
                  Both parties must consent to incident transfers.
                </p>
              </div>
            </div>
          </div>

          {/* Tenant Selection */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="initiatorTenant">Initiator Organization *</Label>
              <Select
                value={formData.initiatorTenantId}
                onValueChange={(value) => setFormData({ ...formData, initiatorTenantId: value })}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select initiator..." />
                </SelectTrigger>
                <SelectContent>
                  {availableTenants
                    .filter(t => t.id !== formData.recipientTenantId)
                    .map(tenant => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="recipientTenant">Recipient Organization *</Label>
              <Select
                value={formData.recipientTenantId}
                onValueChange={(value) => setFormData({ ...formData, recipientTenantId: value })}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select recipient..." />
                </SelectTrigger>
                <SelectContent>
                  {availableTenants
                    .filter(t => t.id !== formData.initiatorTenantId)
                    .map(tenant => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Incident Transfer Toggle */}
          <div className="flex items-center space-x-2 p-4 bg-gray-50 rounded-lg">
            <Checkbox
              id="incidentTransfer"
              checked={formData.incidentTransferAllowed}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, incidentTransferAllowed: checked as boolean })
              }
            />
            <label
              htmlFor="incidentTransfer"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Enable incident transfer between these organizations
            </label>
          </div>

          {formData.incidentTransferAllowed && (
            <>
              {/* Allowed Priorities */}
              <div>
                <Label className="mb-3 block">Allowed Incident Priorities *</Label>
                <div className="grid grid-cols-2 gap-3">
                  {(['critical', 'high', 'medium', 'low'] as IncidentPriority[]).map((priority) => (
                    <div key={priority} className="flex items-center space-x-2 p-3 bg-white border border-gray-200 rounded-lg">
                      <Checkbox
                        id={priority}
                        checked={formData.allowedPriorities.includes(priority)}
                        onCheckedChange={() => togglePriority(priority)}
                      />
                      <label
                        htmlFor={priority}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                      >
                        {priority}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Geographic Constraints */}
              <div>
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Geographic Constraints
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="maxDistance">Maximum Transfer Distance (km) *</Label>
                    <Input
                      id="maxDistance"
                      type="number"
                      value={formData.maxDistanceKm}
                      onChange={(e) => setFormData({ ...formData, maxDistanceKm: parseInt(e.target.value) })}
                      className="mt-1.5"
                      min="1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="maxTransfers">Max Transfers Per Day</Label>
                    <Input
                      id="maxTransfers"
                      type="number"
                      value={formData.maxTransfersPerDay}
                      onChange={(e) => setFormData({ ...formData, maxTransfersPerDay: parseInt(e.target.value) })}
                      className="mt-1.5"
                      min="1"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <Label htmlFor="allowedRegions">Allowed Regions (comma-separated)</Label>
                  <Input
                    id="allowedRegions"
                    value={formData.allowedRegions}
                    onChange={(e) => setFormData({ ...formData, allowedRegions: e.target.value })}
                    placeholder="e.g., Harare, Bulawayo, Mutare"
                    className="mt-1.5"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave empty for "All Regions"</p>
                </div>
              </div>
            </>
          )}

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any additional notes about this relationship..."
              className="mt-1.5"
              rows={3}
            />
          </div>

          {/* Summary */}
          {formData.initiatorTenantId && formData.recipientTenantId && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-900">Relationship Summary</h4>
                  <p className="text-sm text-green-700 mt-1">
                    {availableTenants.find(t => t.id === formData.initiatorTenantId)?.name} will be able to{' '}
                    {formData.incidentTransferAllowed ? (
                      <>
                        transfer <strong>{formData.allowedPriorities.join(', ')}</strong> priority incidents
                        to {availableTenants.find(t => t.id === formData.recipientTenantId)?.name} within{' '}
                        <strong>{formData.maxDistanceKm} km</strong>
                      </>
                    ) : (
                      'view relationship but incident transfer is disabled'
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            disabled={!formData.initiatorTenantId || !formData.recipientTenantId}
          >
            <Send className="h-4 w-4 mr-2" />
            Create Relationship
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
