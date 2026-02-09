import { useState, useEffect } from 'react';
import { Edit } from 'lucide-react';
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
import { Textarea } from '@/app/components/ui/textarea';
import type { Ambulance } from '@/app/types/ambulance';

interface EditAmbulanceDialogProps {
  open: boolean;
  onClose: () => void;
  ambulance: Ambulance;
  onUpdate: (ambulanceData: Partial<Ambulance>) => void;
}

export function EditAmbulanceDialog({ open, onClose, ambulance, onUpdate }: EditAmbulanceDialogProps) {
  const [formData, setFormData] = useState({
    baseLocation: ambulance.baseLocation,
    mileage: ambulance.mileage,
    lastServiceDate: ambulance.lastServiceDate || '',
    nextServiceDate: ambulance.nextServiceDate || '',
    insuranceExpiry: ambulance.insuranceExpiry || '',
    licenseExpiry: ambulance.licenseExpiry || '',
    gpsTrackerId: ambulance.gpsTrackerId || '',
    notes: ambulance.notes || '',
  });

  useEffect(() => {
    setFormData({
      baseLocation: ambulance.baseLocation,
      mileage: ambulance.mileage,
      lastServiceDate: ambulance.lastServiceDate || '',
      nextServiceDate: ambulance.nextServiceDate || '',
      insuranceExpiry: ambulance.insuranceExpiry || '',
      licenseExpiry: ambulance.licenseExpiry || '',
      gpsTrackerId: ambulance.gpsTrackerId || '',
      notes: ambulance.notes || '',
    });
  }, [ambulance]);

  const handleSubmit = () => {
    onUpdate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5 text-blue-600" />
            Edit Ambulance Details
          </DialogTitle>
          <DialogDescription>
            {ambulance.callSign} • {ambulance.registrationNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div>
            <Label htmlFor="baseLocation">Base Location</Label>
            <Select
              value={formData.baseLocation}
              onValueChange={(value) => setFormData({ ...formData, baseLocation: value })}
            >
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Harare Central Base">Harare Central Base</SelectItem>
                <SelectItem value="Bulawayo Base">Bulawayo Base</SelectItem>
                <SelectItem value="Mutare Base">Mutare Base</SelectItem>
                <SelectItem value="Gweru Base">Gweru Base</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="mileage">Current Mileage (km)</Label>
            <Input
              id="mileage"
              type="number"
              min="0"
              value={formData.mileage}
              onChange={(e) => setFormData({ ...formData, mileage: parseInt(e.target.value) })}
              className="mt-1.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="lastServiceDate">Last Service Date</Label>
              <Input
                id="lastServiceDate"
                type="date"
                value={formData.lastServiceDate}
                onChange={(e) => setFormData({ ...formData, lastServiceDate: e.target.value })}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="nextServiceDate">Next Service Date</Label>
              <Input
                id="nextServiceDate"
                type="date"
                value={formData.nextServiceDate}
                onChange={(e) => setFormData({ ...formData, nextServiceDate: e.target.value })}
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="insuranceExpiry">Insurance Expiry Date</Label>
              <Input
                id="insuranceExpiry"
                type="date"
                value={formData.insuranceExpiry}
                onChange={(e) => setFormData({ ...formData, insuranceExpiry: e.target.value })}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="licenseExpiry">License Expiry Date</Label>
              <Input
                id="licenseExpiry"
                type="date"
                value={formData.licenseExpiry}
                onChange={(e) => setFormData({ ...formData, licenseExpiry: e.target.value })}
                className="mt-1.5"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="gpsTrackerId">GPS Tracker ID</Label>
            <Input
              id="gpsTrackerId"
              value={formData.gpsTrackerId}
              onChange={(e) => setFormData({ ...formData, gpsTrackerId: e.target.value })}
              className="mt-1.5"
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="mt-1.5"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
