import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import type { Ambulance } from '@/app/types/ambulance';

interface SuspendAmbulanceDialogProps {
  open: boolean;
  onClose: () => void;
  ambulance: Ambulance;
  onSuspend: (reason: string) => void;
}

const SUSPEND_REASONS = [
  'Scheduled maintenance',
  'Engine failure',
  'Transmission issues',
  'Electrical problems',
  'Accident damage',
  'Equipment malfunction',
  'Failed inspection',
  'Insurance lapsed',
  'License expired',
  'Other (specify below)',
];

export function SuspendAmbulanceDialog({ open, onClose, ambulance, onSuspend }: SuspendAmbulanceDialogProps) {
  const [reason, setReason] = useState('');
  const [selectedReason, setSelectedReason] = useState('');

  const handleSubmit = () => {
    const finalReason = selectedReason === 'Other (specify below)' ? reason : selectedReason;
    onSuspend(finalReason);
    setReason('');
    setSelectedReason('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            Suspend Ambulance
          </DialogTitle>
          <DialogDescription>
            {ambulance.callSign} • {ambulance.registrationNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-4">
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-orange-900">Suspension Notice</h4>
                <p className="text-sm text-orange-700 mt-1">
                  This ambulance will be marked as unavailable for dispatch. You can reactivate it at any time.
                </p>
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="suspendReason">Reason for Suspension *</Label>
            <Select
              value={selectedReason}
              onValueChange={setSelectedReason}
            >
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {SUSPEND_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedReason === 'Other (specify below)' && (
            <div>
              <Label htmlFor="customReason">Please specify *</Label>
              <Textarea
                id="customReason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe the reason for suspension..."
                className="mt-1.5"
                rows={3}
              />
            </div>
          )}

          {selectedReason && selectedReason !== 'Other (specify below)' && (
            <div>
              <Label htmlFor="additionalNotes">Additional Notes (Optional)</Label>
              <Textarea
                id="additionalNotes"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Add any additional details..."
                className="mt-1.5"
                rows={2}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-orange-600 hover:bg-orange-700"
            disabled={!selectedReason || (selectedReason === 'Other (specify below)' && !reason)}
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Suspend Ambulance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
