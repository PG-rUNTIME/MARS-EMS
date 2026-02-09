import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Users, 
  Phone, 
  AlertTriangle,
  Plus,
  List,
  Clock,
  TrendingUp,
  Info,
} from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Separator } from '@/app/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/app/components/ui/alert';
import { CreateEventIncidentDialog } from './CreateEventIncidentDialog';
import { EventIncidentsList } from './EventIncidentsList';
import type { DriverEvent, EventStatus } from '@/app/types/driverEvents';

interface EventDetailProps {
  event: DriverEvent;
  onBack: () => void;
}

const statusConfig: Record<EventStatus, { label: string; color: string; bgColor: string }> = {
  upcoming: { label: 'Upcoming', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  active: { label: 'Active Now', color: 'text-green-700', bgColor: 'bg-green-100' },
  completed: { label: 'Completed', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  cancelled: { label: 'Cancelled', color: 'text-red-700', bgColor: 'bg-red-100' },
};

export function EventDetail({ event, onBack }: EventDetailProps) {
  const [showCreateIncident, setShowCreateIncident] = useState(false);
  const [showIncidentsList, setShowIncidentsList] = useState(false);

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEventDuration = () => {
    const start = new Date(event.startDate);
    const end = new Date(event.endDate);
    const hours = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60));
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  };

  const isEventActive = event.status === 'active';
  const canCreateIncident = isEventActive;

  if (showIncidentsList) {
    return (
      <EventIncidentsList 
        event={event} 
        onBack={() => setShowIncidentsList(false)} 
      />
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3">
        <div className="flex items-center gap-3 mb-3">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={onBack}
            className="flex-shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-gray-900 truncate">
              {event.eventName}
            </h1>
            <p className="text-sm text-gray-600">{event.eventType}</p>
          </div>
          <Badge 
            className={`${statusConfig[event.status].bgColor} ${statusConfig[event.status].color} flex-shrink-0`}
          >
            {statusConfig[event.status].label}
          </Badge>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-4 space-y-4">
          {/* Active Event Alert */}
          {isEventActive && (
            <Alert className="bg-green-50 border-green-200">
              <AlertTriangle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-900">Event Active</AlertTitle>
              <AlertDescription className="text-green-700">
                You are currently on-site. Use the buttons below to report incidents or view active cases.
              </AlertDescription>
            </Alert>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                className="w-full h-14 bg-red-600 hover:bg-red-700 text-white text-base"
                onClick={() => setShowCreateIncident(true)}
                disabled={!canCreateIncident}
              >
                <Plus className="h-5 w-5 mr-2" />
                Report Incident
              </Button>
              <Button 
                variant="outline" 
                className="w-full h-12"
                onClick={() => setShowIncidentsList(true)}
              >
                <List className="h-5 w-5 mr-2" />
                View Event Incidents
                {event.incidentCount! > 0 && (
                  <Badge className="ml-auto bg-gray-900 text-white">
                    {event.incidentCount}
                  </Badge>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Event Statistics */}
          {event.status === 'active' && event.incidentCount! > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Incident Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {event.incidentCount || 0}
                    </div>
                    <div className="text-xs text-gray-600">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      {event.activeIncidents || 0}
                    </div>
                    <div className="text-xs text-gray-600">Active</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {event.completedIncidents || 0}
                    </div>
                    <div className="text-xs text-gray-600">Completed</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Event Details */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Location */}
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gray-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{event.location}</p>
                  <p className="text-sm text-gray-600">{event.address}</p>
                </div>
              </div>

              <Separator />

              {/* Schedule */}
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-gray-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Start:</span>
                      <span className="text-sm font-medium text-gray-900">
                        {formatDateTime(event.startDate)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">End:</span>
                      <span className="text-sm font-medium text-gray-900">
                        {formatDateTime(event.endDate)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t">
                      <span className="text-sm text-gray-600">Duration:</span>
                      <span className="text-sm font-medium text-gray-900">
                        {getEventDuration()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Description */}
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-gray-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">{event.description}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Expected: {event.expectedAttendees.toLocaleString()} attendees
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Resources & Locations */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">On-Site Resources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {event.medicalTentLocation && (
                <div>
                  <p className="text-xs text-gray-600 mb-1">Medical Tent</p>
                  <p className="text-sm font-medium text-gray-900">
                    {event.medicalTentLocation}
                  </p>
                </div>
              )}
              
              {event.commandPostLocation && (
                <div>
                  <p className="text-xs text-gray-600 mb-1">Command Post</p>
                  <p className="text-sm font-medium text-gray-900">
                    {event.commandPostLocation}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assigned Crew */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Your Crew
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {event.assignedAmbulances[0].crew.map((member) => (
                  <div key={member.id} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{member.name}</p>
                      <p className="text-sm text-gray-600 capitalize">{member.role}</p>
                    </div>
                    {member.phone && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={`tel:${member.phone}`}>
                          <Phone className="h-4 w-4 mr-1" />
                          Call
                        </a>
                      </Button>
                    )}
                  </div>
                ))}
                <Separator className="my-2" />
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Ambulance</span>
                    <Badge variant="outline" className="font-mono">
                      {event.assignedAmbulances[0].callSign}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Coordinator */}
          {event.eventCoordinator && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Event Coordinator</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">
                      {event.eventCoordinator.name}
                    </p>
                    <p className="text-sm text-gray-600">Main Contact</p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`tel:${event.eventCoordinator.phone}`}>
                      <Phone className="h-4 w-4 mr-1" />
                      Call
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Read-Only Notice */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Event details are read-only. To report incidents or update status, use the action buttons above.
            </AlertDescription>
          </Alert>
        </div>
      </div>

      {/* Create Incident Dialog */}
      {showCreateIncident && (
        <CreateEventIncidentDialog
          event={event}
          onClose={() => setShowCreateIncident(false)}
          onIncidentCreated={() => {
            setShowCreateIncident(false);
            // In real app, refresh event data
          }}
        />
      )}
    </div>
  );
}
