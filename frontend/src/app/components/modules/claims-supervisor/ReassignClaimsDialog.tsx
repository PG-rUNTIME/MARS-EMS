import { useState } from 'react';
import { RefreshCw, Users, AlertTriangle } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';

interface ReassignClaimsDialogProps {
  open: boolean;
  onClose: () => void;
  claimIds: string[];
  officers: Array<{ id: string; name: string }>;
  onReassign: (officerId: string, reason: string) => void;
}

export function ReassignClaimsDialog({
  open,
  onClose,
  claimIds,
  officers,
  onReassign,
}: ReassignClaimsDialogProps) {
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [reason, setReason] = useState('');
  const [notifyOfficers, setNotifyOfficers] = useState(true);

  const handleSubmit = () => {
    if (!selectedOfficer || !reason) return;
    onReassign(selectedOfficer, reason);
    
    // Reset
    setSelectedOfficer('');
    setReason('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-blue-600" />
            Reassign Claims
          </DialogTitle>
          <DialogDescription>
            Reassign {claimIds.length} claim{claimIds.length > 1 ? 's' : ''} to a different Claims Officer
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Information Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900">Reassignment Notice</h4>
                <p className="text-sm text-blue-700 mt-1">
                  This action will immediately transfer ownership of the selected claim(s) to the new officer.
                  Both the previous and new officer will be notified.
                </p>
              </div>
            </div>
          </div>

          {/* Selected Claims */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">Claims to Reassign</h4>
            <div className="flex flex-wrap gap-2">
              {claimIds.slice(0, 10).map(id => (
                <span key={id} className="px-3 py-1 bg-white border border-gray-200 rounded-md text-sm font-mono">
                  {id}
                </span>
              ))}
              {claimIds.length > 10 && (
                <span className="px-3 py-1 bg-gray-200 border border-gray-300 rounded-md text-sm">
                  +{claimIds.length - 10} more
                </span>
              )}
            </div>
          </div>

          {/* Officer Selection */}
          <div>
            <Label htmlFor="officer" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Assign to Claims Officer *
            </Label>
            <Select value={selectedOfficer} onValueChange={setSelectedOfficer}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select an officer..." />
              </SelectTrigger>
              <SelectContent>
                {officers.map(officer => (
                  <SelectItem key={officer.id} value={officer.id}>
                    {officer.name} ({officer.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500 mt-1">
              Choose the officer who will take ownership of these claims
            </p>
          </div>

          {/* Reason */}
          <div>
            <Label htmlFor="reason">Reason for Reassignment *</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Workload balancing, Officer expertise, Coverage during leave..."
              className="mt-1.5"
              rows={4}
            />
            <p className="text-xs text-gray-500 mt-1">
              This reason will be logged in the audit trail and included in officer notifications
            </p>
          </div>

          {/* Notification Options */}
          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              id="notifyOfficers"
              checked={notifyOfficers}
              onChange={(e) => setNotifyOfficers(e.target.checked)}
              className="mt-1"
            />
            <label htmlFor="notifyOfficers" className="flex-1">
              <p className="text-sm font-medium text-gray-900">
                Notify both officers immediately
              </p>
              <p className="text-xs text-gray-600 mt-1">
                Send email and system notifications to both the previous and new Claims Officer
              </p>
            </label>
          </div>

          {/* Preview */}
          {selectedOfficer && reason && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="font-semibold text-green-900 mb-2">Reassignment Preview</h4>
              <div className="space-y-1 text-sm text-green-700">
                <p>
                  <strong>{claimIds.length}</strong> claim{claimIds.length > 1 ? 's' : ''} will be reassigned to{' '}
                  <strong>{officers.find(o => o.id === selectedOfficer)?.name}</strong>
                </p>
                <p>Reason: {reason}</p>
                {notifyOfficers && (
                  <p className="text-xs mt-2">
                    ✓ Email notifications will be sent to all affected officers
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Audit Notice */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-yellow-900">
              <strong>Audit Trail:</strong> This reassignment action will be logged with your supervisor ID,
              timestamp, and the reason provided. Full claim history will be preserved.
            </p>
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-blue-600 hover:bg-blue-700"
            disabled={!selectedOfficer || !reason}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Confirm Reassignment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
