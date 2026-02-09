import { useState, useEffect } from 'react';
import { Settings, MapPin, CheckCircle2 } from 'lucide-react';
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
import { Checkbox } from '@/app/components/ui/checkbox';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';
import type { TenantRelationship, IncidentPriority } from '@/app/types/tenantRelationships';

interface ConfigureRelationshipDialogProps {
  open: boolean;
  onClose: () => void;
  relationship: TenantRelationship;
  onUpdate: (relData: Partial<TenantRelationship>) => void;
}

export function ConfigureRelationshipDialog({
  open,
  onClose,
  relationship,
  onUpdate,
}: ConfigureRelationshipDialogProps) {
  const [formData, setFormData] = useState({
    incidentTransferAllowed: relationship.scope.incidentTransferAllowed,
    allowedPriorities: relationship.scope.allowedPriorities,
    maxDistanceKm: relationship.scope.geographicConstraints.maxDistanceKm,
    allowedRegions: relationship.scope.geographicConstraints.allowedRegions.join(', '),
    maxTransfersPerDay: relationship.scope.maxTransfersPerDay || 10,
    notes: relationship.notes || '',
  });

  useEffect(() => {
    setFormData({
      incidentTransferAllowed: relationship.scope.incidentTransferAllowed,
      allowedPriorities: relationship.scope.allowedPriorities,
      maxDistanceKm: relationship.scope.geographicConstraints.maxDistanceKm,
      allowedRegions: relationship.scope.geographicConstraints.allowedRegions.join(', '),
      maxTransfersPerDay: relationship.scope.maxTransfersPerDay || 10,
      notes: relationship.notes || '',
    });
  }, [relationship]);

  const handleSubmit = () => {
    const updatedData: Partial<TenantRelationship> = {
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

    onUpdate(updatedData);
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
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Configure Relationship Scope
              </DialogTitle>
              <DialogDescription>
                {relationship.initiatorTenantName} → {relationship.recipientTenantName}
              </DialogDescription>
            </div>
            <Badge
              className={
                relationship.status === 'active'
                  ? 'bg-green-100 text-green-800'
                  : relationship.status === 'pending'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-800'
              }
            >
              {relationship.status}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-4">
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
          {formData.incidentTransferAllowed && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900">Updated Configuration</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Transfers allowed for <strong>{formData.allowedPriorities.join(', ')}</strong> priority
                    incidents within <strong>{formData.maxDistanceKm} km</strong>,
                    limited to <strong>{formData.maxTransfersPerDay}</strong> per day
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
          >
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
