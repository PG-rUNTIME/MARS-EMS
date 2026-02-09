import { useState } from 'react';
import { XCircle } from 'lucide-react';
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

interface DisposeAmbulanceDialogProps {
  open: boolean;
  onClose: () => void;
  ambulance: Ambulance;
  onDispose: (reason: string) => void;
}

const DISPOSE_REASONS = [
  'End of service life',
  'High mileage - uneconomical to repair',
  'Major accident - total loss',
  'Structural damage beyond repair',
  'Sold to another organization',
  'Replaced with newer model',
  'Regulatory non-compliance',
  'Other (specify below)',
];

export function DisposeAmbulanceDialog({ open, onClose, ambulance, onDispose }: DisposeAmbulanceDialogProps) {
  const [reason, setReason] = useState('');
  const [selectedReason, setSelectedReason] = useState('');

  const handleSubmit = () => {
    const finalReason = selectedReason === 'Other (specify below)' ? reason : selectedReason;
    onDispose(finalReason);
    setReason('');
    setSelectedReason('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-600" />
            Dispose Ambulance
          </DialogTitle>
          <DialogDescription>
            {ambulance.callSign} • {ambulance.registrationNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-red-900">Permanent Disposal</h4>
                <p className="text-sm text-red-700 mt-1">
                  This ambulance will be permanently removed from active service. This action marks the vehicle
                  as disposed in the system but retains the record for historical and audit purposes.
                </p>
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="disposeReason">Reason for Disposal *</Label>
            <Select
              value={selectedReason}
              onValueChange={setSelectedReason}
            >
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {DISPOSE_REASONS.map((r) => (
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
                placeholder="Describe the reason for disposal..."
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

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-yellow-900">
              <strong>Note:</strong> The ambulance record will be retained for audit and historical purposes.
              Equipment inventory should be recovered and redistributed before disposal.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-red-600 hover:bg-red-700"
            disabled={!selectedReason || (selectedReason === 'Other (specify below)' && !reason)}
          >
            <XCircle className="h-4 w-4 mr-2" />
            Dispose Ambulance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
