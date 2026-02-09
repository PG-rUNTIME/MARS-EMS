import { useState } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  Ambulance,
  Clock,
  Building,
  Phone,
  User,
  AlertTriangle,
  Trophy,
  Music,
  X,
} from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';

interface Event {
  id: string;
  name: string;
  type: 'sports' | 'concert' | 'corporate' | 'public';
  date: string;
  time: string;
  location: string;
  expectedAttendance: number;
  assignedUnits: string[];
  assignedCrew: string[];
  status: 'scheduled' | 'active' | 'completed';
  riskLevel: 'low' | 'medium' | 'high';
  contactPerson: string;
  contactPhone: string;
}

interface ScheduleEventFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (event: Event) => void;
}

const availableUnits = [
  'MARS-01', 'MARS-02', 'MARS-03', 'MARS-04',
  'MARS-05', 'MARS-06', 'MARS-07', 'MARS-08',
  'MARS-09', 'MARS-10',
];

const availableCrew = [
  'Dr. Tendai C.',
  'EMT Sarah K.',
  'Paramedic John N.',
  'EMT Lisa M.',
  'Lead James S.',
  'Paramedic Grace T.',
  'EMT Michael D.',
  'Dr. Peter M.',
  'EMT Jane K.',
  'Paramedic David C.',
  'Dr. Maria S.',
  'EMT Robert K.',
];

export function ScheduleEventForm({ open, onClose, onSubmit }: ScheduleEventFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'sports' as 'sports' | 'concert' | 'corporate' | 'public',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    expectedAttendance: '',
    riskLevel: 'medium' as 'low' | 'medium' | 'high',
    contactPerson: '',
    contactPhone: '',
    notes: '',
  });

  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [selectedCrew, setSelectedCrew] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newEvent: Event = {
      id: `EVT-${String(Date.now()).slice(-6)}`,
      name: formData.name,
      type: formData.type,
      date: formData.date,
      time: `${formData.startTime} - ${formData.endTime}`,
      location: formData.location,
      expectedAttendance: parseInt(formData.expectedAttendance),
      assignedUnits: selectedUnits,
      assignedCrew: selectedCrew,
      status: 'scheduled',
      riskLevel: formData.riskLevel,
      contactPerson: formData.contactPerson,
      contactPhone: formData.contactPhone,
    };

    onSubmit(newEvent);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      name: '',
      type: 'sports',
      date: '',
      startTime: '',
      endTime: '',
      location: '',
      expectedAttendance: '',
      riskLevel: 'medium',
      contactPerson: '',
      contactPhone: '',
      notes: '',
    });
    setSelectedUnits([]);
    setSelectedCrew([]);
    onClose();
  };

  const toggleUnit = (unit: string) => {
    setSelectedUnits(prev =>
      prev.includes(unit)
        ? prev.filter(u => u !== unit)
        : [...prev, unit]
    );
  };

  const toggleCrew = (crew: string) => {
    setSelectedCrew(prev =>
      prev.includes(crew)
        ? prev.filter(c => c !== crew)
        : [...prev, crew]
    );
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'sports':
        return <Trophy className="h-4 w-4" />;
      case 'concert':
        return <Music className="h-4 w-4" />;
      case 'corporate':
        return <Building className="h-4 w-4" />;
      default:
        return <Calendar className="h-4 w-4" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Calendar className="h-5 w-5 text-red-600" />
            Schedule Event Coverage
          </DialogTitle>
          <DialogDescription>
            Plan and assign EMS resources for upcoming events and gatherings
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Event Details */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <Building className="h-4 w-4" />
              Event Details
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">Event Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Harare International Marathon 2026"
                  required
                />
              </div>

              <div>
                <Label htmlFor="type">Event Type *</Label>
                <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sports">
                      <span className="flex items-center gap-2">
                        <Trophy className="h-4 w-4" />
                        Sports Event
                      </span>
                    </SelectItem>
                    <SelectItem value="concert">
                      <span className="flex items-center gap-2">
                        <Music className="h-4 w-4" />
                        Concert/Festival
                      </span>
                    </SelectItem>
                    <SelectItem value="corporate">
                      <span className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        Corporate Event
                      </span>
                    </SelectItem>
                    <SelectItem value="public">
                      <span className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Public Gathering
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="riskLevel">Risk Assessment *</Label>
                <Select value={formData.riskLevel} onValueChange={(value: any) => setFormData({ ...formData, riskLevel: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low Risk</SelectItem>
                    <SelectItem value="medium">Medium Risk</SelectItem>
                    <SelectItem value="high">High Risk</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="date">Event Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="expectedAttendance">Expected Attendance *</Label>
                <Input
                  id="expectedAttendance"
                  type="number"
                  value={formData.expectedAttendance}
                  onChange={(e) => setFormData({ ...formData, expectedAttendance: e.target.value })}
                  placeholder="e.g., 5000"
                  required
                />
              </div>

              <div>
                <Label htmlFor="startTime">Start Time *</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="endTime">End Time *</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  required
                />
              </div>

              <div className="col-span-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g., National Sports Stadium, Harare"
                  required
                />
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Contact Information
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contactPerson">Contact Person *</Label>
                <Input
                  id="contactPerson"
                  value={formData.contactPerson}
                  onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                  placeholder="e.g., Event Organizer Name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="contactPhone">Contact Phone *</Label>
                <Input
                  id="contactPhone"
                  type="tel"
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  placeholder="+263 77 XXX XXXX"
                  required
                />
              </div>
            </div>
          </div>

          {/* Resource Assignment */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <Ambulance className="h-4 w-4" />
              Assign Ambulance Units
            </h3>

            <div className="grid grid-cols-5 gap-2">
              {availableUnits.map((unit) => (
                <Button
                  key={unit}
                  type="button"
                  variant={selectedUnits.includes(unit) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleUnit(unit)}
                  className={selectedUnits.includes(unit) ? 'bg-blue-600 hover:bg-blue-700' : ''}
                >
                  <Ambulance className="h-3 w-3 mr-1" />
                  {unit}
                </Button>
              ))}
            </div>
            {selectedUnits.length > 0 && (
              <p className="text-sm text-gray-600">
                {selectedUnits.length} unit{selectedUnits.length !== 1 ? 's' : ''} selected
              </p>
            )}
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Assign Crew Members
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {availableCrew.map((crew) => (
                <Button
                  key={crew}
                  type="button"
                  variant={selectedCrew.includes(crew) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleCrew(crew)}
                  className={selectedCrew.includes(crew) ? 'bg-green-600 hover:bg-green-700' : ''}
                >
                  <User className="h-3 w-3 mr-1" />
                  {crew}
                </Button>
              ))}
            </div>
            {selectedCrew.length > 0 && (
              <p className="text-sm text-gray-600">
                {selectedCrew.length} crew member{selectedCrew.length !== 1 ? 's' : ''} selected
              </p>
            )}
          </div>

          {/* Additional Notes */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Additional Notes
            </h3>

            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Special instructions, medical considerations, logistics notes..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-red-600 hover:bg-red-700"
              disabled={selectedUnits.length === 0 || selectedCrew.length === 0}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Schedule Event Coverage
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
