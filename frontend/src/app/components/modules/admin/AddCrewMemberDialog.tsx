import { useState } from 'react';
import { Plus, Clock, Check } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Badge } from '@/app/components/ui/badge';

interface DutySchedule {
  monday: { enabled: boolean; startTime: string; endTime: string };
  tuesday: { enabled: boolean; startTime: string; endTime: string };
  wednesday: { enabled: boolean; startTime: string; endTime: string };
  thursday: { enabled: boolean; startTime: string; endTime: string };
  friday: { enabled: boolean; startTime: string; endTime: string };
  saturday: { enabled: boolean; startTime: string; endTime: string };
  sunday: { enabled: boolean; startTime: string; endTime: string };
}

interface AddCrewMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (crewData: any) => void;
}

const defaultSchedule: DutySchedule = {
  monday: { enabled: true, startTime: '08:00', endTime: '17:00' },
  tuesday: { enabled: true, startTime: '08:00', endTime: '17:00' },
  wednesday: { enabled: true, startTime: '08:00', endTime: '17:00' },
  thursday: { enabled: true, startTime: '08:00', endTime: '17:00' },
  friday: { enabled: true, startTime: '08:00', endTime: '17:00' },
  saturday: { enabled: false, startTime: '08:00', endTime: '17:00' },
  sunday: { enabled: false, startTime: '08:00', endTime: '17:00' },
};

const dayNames = [
  { key: 'monday' as const, label: 'Monday' },
  { key: 'tuesday' as const, label: 'Tuesday' },
  { key: 'wednesday' as const, label: 'Wednesday' },
  { key: 'thursday' as const, label: 'Thursday' },
  { key: 'friday' as const, label: 'Friday' },
  { key: 'saturday' as const, label: 'Saturday' },
  { key: 'sunday' as const, label: 'Sunday' },
];

export function AddCrewMemberDialog({ open, onOpenChange, onAdd }: AddCrewMemberDialogProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'paramedic' as 'paramedic' | 'emt' | 'driver' | 'supervisor' | 'doctor',
    certificationLevel: '',
    base: '',
    assignedAmbulance: '',
  });
  const [schedule, setSchedule] = useState<DutySchedule>(defaultSchedule);

  const handleScheduleToggle = (day: keyof DutySchedule) => {
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule[day],
        enabled: !schedule[day].enabled,
      },
    });
  };

  const handleTimeChange = (day: keyof DutySchedule, field: 'startTime' | 'endTime', value: string) => {
    setSchedule({
      ...schedule,
      [day]: {
        ...schedule[day],
        [field]: value,
      },
    });
  };

  const handleSubmit = () => {
    onAdd({
      ...formData,
      dutySchedule: schedule,
      dutyStatus: 'off_duty',
      certifications: [],
      joinDate: new Date().toISOString().split('T')[0],
    });
    
    // Reset form
    setFormData({
      name: '',
      email: '',
      phone: '',
      role: 'paramedic',
      certificationLevel: '',
      base: '',
      assignedAmbulance: '',
    });
    setSchedule(defaultSchedule);
    setStep(1);
    onOpenChange(false);
  };

  const isStep1Valid = formData.name && formData.email && formData.phone && formData.role && formData.certificationLevel && formData.base;
  const activeDays = Object.values(schedule).filter(day => day.enabled).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Crew Member</DialogTitle>
          <DialogDescription>
            {step === 1 && 'Enter crew member details'}
            {step === 2 && 'Configure weekly duty schedule'}
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step >= 1 ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
            {step > 1 ? <Check className="h-4 w-4" /> : '1'}
          </div>
          <div className={`w-16 h-0.5 ${step >= 2 ? 'bg-red-600' : 'bg-gray-200'}`} />
          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step >= 2 ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
            2
          </div>
        </div>

        {/* Step 1: Basic Details */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Full Name <span className="text-red-600">*</span></Label>
                <Input
                  placeholder="Enter full name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div>
                <Label>Email Address <span className="text-red-600">*</span></Label>
                <Input
                  type="email"
                  placeholder="email@mars.co.zw"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div>
                <Label>Phone Number <span className="text-red-600">*</span></Label>
                <Input
                  placeholder="+263 77 123 4567"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div>
                <Label>Role <span className="text-red-600">*</span></Label>
                <Select value={formData.role} onValueChange={(value: any) => setFormData({ ...formData, role: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="doctor">Doctor</SelectItem>
                    <SelectItem value="paramedic">Paramedic</SelectItem>
                    <SelectItem value="emt">EMT</SelectItem>
                    <SelectItem value="driver">Driver</SelectItem>
                    <SelectItem value="supervisor">Supervisor</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Certification Level <span className="text-red-600">*</span></Label>
                <Input
                  placeholder="e.g., Advanced Life Support"
                  value={formData.certificationLevel}
                  onChange={(e) => setFormData({ ...formData, certificationLevel: e.target.value })}
                />
              </div>

              <div>
                <Label>Base Station <span className="text-red-600">*</span></Label>
                <Select value={formData.base} onValueChange={(value) => setFormData({ ...formData, base: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select base" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Harare Central">Harare Central</SelectItem>
                    <SelectItem value="Bulawayo">Bulawayo</SelectItem>
                    <SelectItem value="Chitungwiza">Chitungwiza</SelectItem>
                    <SelectItem value="Mutare">Mutare</SelectItem>
                    <SelectItem value="Gweru">Gweru</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Assigned Ambulance</Label>
                <Input
                  placeholder="e.g., MARS-01 (optional)"
                  value={formData.assignedAmbulance}
                  onChange={(e) => setFormData({ ...formData, assignedAmbulance: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Duty Schedule */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-4 w-4 text-blue-600" />
                <p className="text-sm font-medium text-blue-900">Weekly Duty Schedule</p>
              </div>
              <p className="text-xs text-blue-700">
                Configure which days and hours this crew member is typically on duty. This helps dispatchers know crew availability.
              </p>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium">Active Days:</span>
              <Badge className="bg-green-100 text-green-800">
                {activeDays} {activeDays === 1 ? 'day' : 'days'} per week
              </Badge>
            </div>

            <div className="space-y-3">
              {dayNames.map(({ key, label }) => (
                <div key={key} className="border rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id={`day-${key}`}
                        checked={schedule[key].enabled}
                        onCheckedChange={() => handleScheduleToggle(key)}
                      />
                      <label
                        htmlFor={`day-${key}`}
                        className="text-sm font-medium cursor-pointer select-none"
                      >
                        {label}
                      </label>
                    </div>
                    {schedule[key].enabled && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                        Active
                      </Badge>
                    )}
                  </div>

                  {schedule[key].enabled && (
                    <div className="grid grid-cols-2 gap-3 mt-3 pl-8">
                      <div>
                        <Label className="text-xs text-gray-600">Start Time</Label>
                        <Input
                          type="time"
                          value={schedule[key].startTime}
                          onChange={(e) => handleTimeChange(key, 'startTime', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-600">End Time</Label>
                        <Input
                          type="time"
                          value={schedule[key].endTime}
                          onChange={(e) => handleTimeChange(key, 'endTime', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
              <p className="font-medium mb-1">Note:</p>
              <p>This schedule is for planning purposes. Actual duty status must still be managed through the "Change Duty Status" option.</p>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          {step === 2 && (
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
          )}
          <Button variant="outline" onClick={() => {
            setStep(1);
            onOpenChange(false);
          }}>
            Cancel
          </Button>
          {step === 1 ? (
            <Button 
              onClick={() => setStep(2)}
              disabled={!isStep1Valid}
              className="bg-red-600 hover:bg-red-700"
            >
              Next: Configure Schedule
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit}
              className="bg-red-600 hover:bg-red-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Crew Member
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
