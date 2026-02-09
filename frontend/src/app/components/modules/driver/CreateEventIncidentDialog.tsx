import { AlertTriangle, CheckCircle2, MapPin, FileText, Send, X } from 'lucide-react';
import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/app/components/ui/alert';
import { Checkbox } from '@/app/components/ui/checkbox';
import type { DriverEvent, EventIncidentType, EventIncidentPriority } from '@/app/types/driverEvents';

interface CreateEventIncidentDialogProps {
  event: DriverEvent;
  onClose: () => void;
  onIncidentCreated: () => void;
}

const incidentTypes: { value: EventIncidentType; label: string; icon: string }[] = [
  { value: 'medical-emergency', label: 'Medical Emergency', icon: '🚨' },
  { value: 'cardiac-arrest', label: 'Cardiac Arrest', icon: '❤️' },
  { value: 'breathing-difficulty', label: 'Breathing Difficulty', icon: '💨' },
  { value: 'trauma', label: 'Trauma / Injury', icon: '🩹' },
  { value: 'minor-injury', label: 'Minor Injury', icon: '🤕' },
  { value: 'heat-exhaustion', label: 'Heat Exhaustion', icon: '🌡️' },
  { value: 'dehydration', label: 'Dehydration', icon: '💧' },
  { value: 'allergic-reaction', label: 'Allergic Reaction', icon: '⚠️' },
  { value: 'crowd-crush', label: 'Crowd Crush', icon: '👥' },
  { value: 'fall', label: 'Fall', icon: '⬇️' },
  { value: 'other', label: 'Other', icon: '📋' },
];

const priorityLevels: { value: EventIncidentPriority; label: string; color: string; bgColor: string }[] = [
  { value: 'critical', label: 'Critical', color: 'text-red-700', bgColor: 'bg-red-100' },
  { value: 'high', label: 'High', color: 'text-orange-700', bgColor: 'bg-orange-100' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
  { value: 'low', label: 'Low', color: 'text-green-700', bgColor: 'bg-green-100' },
];

export function CreateEventIncidentDialog({ event, onClose, onIncidentCreated }: CreateEventIncidentDialogProps) {
  const [type, setType] = useState<EventIncidentType | ''>('');
  const [priority, setPriority] = useState<EventIncidentPriority>('medium');
  const [locationWithinEvent, setLocationWithinEvent] = useState('');
  const [description, setDescription] = useState('');
  const [transportRequired, setTransportRequired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const canSubmit = type && priority && locationWithinEvent.trim() && description.trim();

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setIsSubmitting(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));

    console.log('Creating event incident:', {
      eventId: event.id,
      type,
      priority,
      locationWithinEvent,
      description,
      transportRequired,
      ambulanceId: event.assignedAmbulances[0].ambulanceId,
      timestamp: new Date().toISOString(),
    });

    setSubmitted(true);
    setIsSubmitting(false);

    // Auto-close after 2 seconds
    setTimeout(() => {
      onIncidentCreated();
    }, 2000);
  };

  if (submitted) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <div className="flex flex-col items-center justify-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Incident Reported</h3>
            <p className="text-center text-gray-600 mb-4">
              Dispatch has been notified and will confirm shortly.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 w-full">
              <p className="text-sm text-blue-900 font-medium mb-1">Next Steps:</p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Await dispatch confirmation</li>
                <li>• Begin patient assessment</li>
                <li>• Prepare for transport if needed</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto p-0">
        {/* Fixed Header */}
        <div className="sticky top-0 bg-white border-b px-6 pt-6 pb-4 z-10">
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <DialogTitle className="text-xl">Report Incident</DialogTitle>
                <DialogDescription className="mt-1">
                  Create incident at {event.eventName}
                </DialogDescription>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={onClose}
                className="flex-shrink-0 -mr-2"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </DialogHeader>

          {/* Event Context */}
          <div className="mt-4 bg-gray-50 rounded-lg p-3 border border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Event</span>
              <Badge variant="outline" className="font-mono text-xs">
                {event.id}
              </Badge>
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm text-gray-600">Ambulance</span>
              <span className="text-sm font-medium text-gray-900">
                {event.assignedAmbulances[0].callSign}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Form */}
        <div className="px-6 pb-6 space-y-5">
          {/* Quick Priority Selection - Large Touch Targets */}
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Priority Level <span className="text-red-600">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {priorityLevels.map((level) => (
                <button
                  key={level.value}
                  type="button"
                  onClick={() => setPriority(level.value)}
                  className={`
                    h-14 rounded-lg border-2 font-medium transition-all
                    ${priority === level.value
                      ? `${level.bgColor} ${level.color} border-current`
                      : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                    }
                  `}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </div>

          {/* Incident Type - Searchable Dropdown */}
          <div>
            <Label htmlFor="incident-type" className="text-base font-semibold mb-2 block">
              Incident Type <span className="text-red-600">*</span>
            </Label>
            <Select value={type} onValueChange={(value) => setType(value as EventIncidentType)}>
              <SelectTrigger id="incident-type" className="h-12 text-base">
                <SelectValue placeholder="Select incident type" />
              </SelectTrigger>
              <SelectContent>
                {incidentTypes.map((incidentType) => (
                  <SelectItem 
                    key={incidentType.value} 
                    value={incidentType.value}
                    className="py-3"
                  >
                    <span className="mr-2">{incidentType.icon}</span>
                    {incidentType.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location Within Event */}
          <div>
            <Label htmlFor="location" className="text-base font-semibold mb-2 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Location Within Event <span className="text-red-600">*</span>
            </Label>
            <Input
              id="location"
              placeholder="e.g., Section A, Row 12 or Near Main Stage"
              value={locationWithinEvent}
              onChange={(e) => setLocationWithinEvent(e.target.value)}
              className="h-12 text-base"
              maxLength={100}
            />
            <p className="text-xs text-gray-500 mt-1">
              Be specific to help locate the incident quickly
            </p>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-base font-semibold mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Brief Description <span className="text-red-600">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Describe the incident briefly..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[100px] text-base resize-none"
              maxLength={500}
            />
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-gray-500">
                Keep it brief - details in PCR
              </p>
              <p className="text-xs text-gray-500">
                {description.length}/500
              </p>
            </div>
          </div>

          {/* Transport Required */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Checkbox
                id="transport"
                checked={transportRequired}
                onCheckedChange={(checked) => setTransportRequired(checked === true)}
                className="mt-1"
              />
              <div className="flex-1">
                <Label htmlFor="transport" className="font-semibold text-gray-900 cursor-pointer">
                  Transport Likely Required
                </Label>
                <p className="text-sm text-gray-700 mt-1">
                  Check if patient will need hospital transport
                </p>
              </div>
            </div>
          </div>

          {/* Dispatch Notification Notice */}
          <Alert className="bg-blue-50 border-blue-200">
            <AlertTriangle className="h-4 w-4 text-blue-600" />
            <AlertTitle className="text-blue-900">Dispatch Will Be Notified</AlertTitle>
            <AlertDescription className="text-blue-700 text-sm">
              This incident will appear in dispatch queue immediately. They will confirm and may assign additional resources.
            </AlertDescription>
          </Alert>
        </div>

        {/* Fixed Footer */}
        <div className="sticky bottom-0 bg-white border-t px-6 py-4 space-y-2">
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
            className="w-full h-12 bg-red-600 hover:bg-red-700 text-white text-base font-semibold"
          >
            {isSubmitting ? (
              <>
                <span className="animate-pulse">Creating Incident...</span>
              </>
            ) : (
              <>
                <Send className="h-5 w-5 mr-2" />
                Report Incident Now
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-full h-10"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
