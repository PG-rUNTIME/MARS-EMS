import { useState } from 'react';
import { Wrench, Calendar, FileText } from 'lucide-react';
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
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import type { Ambulance } from '@/app/types/ambulance';

interface InServiceAmbulanceDialogProps {
  open: boolean;
  onClose: () => void;
  ambulance: Ambulance;
  onInService: (serviceData: {
    type: string;
    description: string;
    serviceProvider: string;
    startDate: string;
    estimatedEndDate?: string;
  }) => void;
}

export function InServiceAmbulanceDialog({
  open,
  onClose,
  ambulance,
  onInService,
}: InServiceAmbulanceDialogProps) {
  const [serviceType, setServiceType] = useState<string>('routine-maintenance');
  const [description, setDescription] = useState('');
  const [serviceProvider, setServiceProvider] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [estimatedEndDate, setEstimatedEndDate] = useState('');

  const handleSubmit = () => {
    if (!description.trim() || !serviceProvider.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    onInService({
      type: serviceType,
      description: description.trim(),
      serviceProvider: serviceProvider.trim(),
      startDate,
      estimatedEndDate: estimatedEndDate || undefined,
    });

    // Reset form
    setServiceType('routine-maintenance');
    setDescription('');
    setServiceProvider('');
    setStartDate(new Date().toISOString().split('T')[0]);
    setEstimatedEndDate('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Wrench className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <DialogTitle>Mark Ambulance In Service</DialogTitle>
              <DialogDescription>
                {ambulance.callSign} - {ambulance.registrationNumber}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="serviceType">Service Type *</Label>
            <Select value={serviceType} onValueChange={setServiceType}>
              <SelectTrigger id="serviceType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="routine-maintenance">Routine Maintenance</SelectItem>
                <SelectItem value="repair">Repair</SelectItem>
                <SelectItem value="inspection">Inspection</SelectItem>
                <SelectItem value="equipment-calibration">Equipment Calibration</SelectItem>
                <SelectItem value="body-work">Body Work</SelectItem>
                <SelectItem value="engine-service">Engine Service</SelectItem>
                <SelectItem value="tire-replacement">Tire Replacement</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Service Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe the service work being performed..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="resize-none"
            />
            <p className="text-xs text-gray-500">
              Be specific about the work being done
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="serviceProvider">Service Provider *</Label>
            <Input
              id="serviceProvider"
              placeholder="e.g., Mercedes-Benz Service Center"
              value={serviceProvider}
              onChange={(e) => setServiceProvider(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimatedEndDate">Estimated End Date</Label>
              <Input
                id="estimatedEndDate"
                type="date"
                value={estimatedEndDate}
                onChange={(e) => setEstimatedEndDate(e.target.value)}
                min={startDate}
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-900">
              <strong>Note:</strong> This ambulance will be marked as unavailable for dispatch until service is completed.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Wrench className="h-4 w-4 mr-2" />
            Mark In Service
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
