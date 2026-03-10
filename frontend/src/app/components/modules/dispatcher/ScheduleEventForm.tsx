import { useState, useEffect } from 'react';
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
  Loader2,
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
import { getAmbulances } from '@/app/services/ambulances';
import { getCrewMembers } from '@/app/services/crews';
import type { Ambulance as AmbulanceType } from '@/app/utils/mockData';
import type { CrewMember } from '@/app/services/crews';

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

  // Live data from API
  const [ambulances, setAmbulances] = useState<AmbulanceType[]>([]);
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([]);
  const [loading, setLoading] = useState(false);

  // Load ambulances and crew when dialog opens
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    Promise.all([getAmbulances(), getCrewMembers()])
      .then(([ambs, crew]) => {
        setAmbulances(ambs);
        setCrewMembers(crew);
      })
      .catch(() => {
        // Fall back to empty lists — user will still see the form
      })
      .finally(() => setLoading(false));
  }, [open]);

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

  const toggleUnit = (callSign: string) => {
    setSelectedUnits(prev =>
      prev.includes(callSign) ? prev.filter(u => u !== callSign) : [...prev, callSign]
    );
  };

  const toggleCrew = (name: string) => {
    setSelectedCrew(prev =>
      prev.includes(name) ? prev.filter(c => c !== name) : [...prev, name]
    );
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'sports':    return <Trophy className="h-4 w-4" />;
      case 'concert':   return <Music className="h-4 w-4" />;
      case 'corporate': return <Building className="h-4 w-4" />;
      default:          return <Calendar className="h-4 w-4" />;
    }
  };

  // Available ambulances = all (dispatcher can assign any, regardless of current status)
  const availableUnits = ambulances.map(a => a.callSign).filter(Boolean);

  // Available crew = all crew members
  const availableCrew = crewMembers;

  const canSubmit = selectedUnits.length > 0 && selectedCrew.length > 0;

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
                        <Trophy className="h-4 w-4" /> Sports Event
                      </span>
                    </SelectItem>
                    <SelectItem value="concert">
                      <span className="flex items-center gap-2">
                        <Music className="h-4 w-4" /> Concert/Festival
                      </span>
                    </SelectItem>
                    <SelectItem value="corporate">
                      <span className="flex items-center gap-2">
                        <Building className="h-4 w-4" /> Corporate Event
                      </span>
                    </SelectItem>
                    <SelectItem value="public">
                      <span className="flex items-center gap-2">
                        <Users className="h-4 w-4" /> Public Gathering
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
                  placeholder="e.g., Event Organiser Name"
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

          {/* Ambulance Units */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <Ambulance className="h-4 w-4" />
              Assign Ambulance Units
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
            </h3>

            {loading ? (
              <div className="text-sm text-gray-500 py-4 text-center">Loading units from fleet...</div>
            ) : availableUnits.length === 0 ? (
              <div className="text-sm text-gray-400 italic">No ambulances found. Check API connectivity.</div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                  {availableUnits.map((callSign) => {
                    const amb = ambulances.find(a => a.callSign === callSign);
                    const isAvailable = amb?.status === 'available';
                    return (
                      <Button
                        key={callSign}
                        type="button"
                        variant={selectedUnits.includes(callSign) ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => toggleUnit(callSign)}
                        className={
                          selectedUnits.includes(callSign)
                            ? 'bg-blue-600 hover:bg-blue-700'
                            : isAvailable
                              ? ''
                              : 'opacity-60'
                        }
                        title={amb ? `${callSign} — ${amb.status}` : callSign}
                      >
                        <Ambulance className="h-3 w-3 mr-1" />
                        {callSign}
                      </Button>
                    );
                  })}
                </div>
                {selectedUnits.length > 0 && (
                  <p className="text-sm text-gray-600">
                    {selectedUnits.length} unit{selectedUnits.length !== 1 ? 's' : ''} selected
                  </p>
                )}
              </>
            )}
          </div>

          {/* Crew Members */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Assign Crew Members
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
            </h3>

            {loading ? (
              <div className="text-sm text-gray-500 py-4 text-center">Loading crew roster...</div>
            ) : availableCrew.length === 0 ? (
              <div className="text-sm text-gray-400 italic">No crew members found. Check API connectivity.</div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableCrew.map((member) => (
                    <Button
                      key={member.id}
                      type="button"
                      variant={selectedCrew.includes(member.name) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleCrew(member.name)}
                      className={
                        selectedCrew.includes(member.name)
                          ? 'bg-green-600 hover:bg-green-700 justify-start'
                          : 'justify-start'
                      }
                      title={`${member.role} — ${member.base}`}
                    >
                      <User className="h-3 w-3 mr-1.5 shrink-0" />
                      <span className="truncate">{member.name}</span>
                    </Button>
                  ))}
                </div>
                {selectedCrew.length > 0 && (
                  <p className="text-sm text-gray-600">
                    {selectedCrew.length} crew member{selectedCrew.length !== 1 ? 's' : ''} selected
                  </p>
                )}
              </>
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
              disabled={!canSubmit}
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
