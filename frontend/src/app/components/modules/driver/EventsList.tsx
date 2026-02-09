import { Calendar, MapPin, Users, Clock, AlertCircle, ChevronRight, Filter } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { EventDetail } from './EventDetail';
import type { DriverEvent, EventStatus } from '@/app/types/driverEvents';

// Mock data for driver's assigned events
const mockDriverEvents: DriverEvent[] = [
  {
    id: 'EVT-2024-001',
    eventName: 'National Stadium Soccer Final',
    eventType: 'Sports - Soccer',
    location: 'National Sports Stadium',
    address: '3 Borrowdale Rd, Harare',
    startDate: '2026-01-20T14:00:00Z',
    endDate: '2026-01-20T18:00:00Z',
    status: 'active',
    description: 'Championship final - estimated 60,000 attendees',
    expectedAttendees: 60000,
    assignedAmbulances: [
      {
        ambulanceId: 'AMB-015',
        callSign: 'MARS-15',
        type: 'als',
        crew: [
          { id: 'driver-001', name: 'David Mutasa', role: 'driver' },
          { id: 'para-008', name: 'James Chikwanha', role: 'paramedic' },
        ],
      },
    ],
    assignedBy: 'Michael Banda',
    assignedAt: '2026-01-19T10:00:00Z',
    medicalTentLocation: 'East Gate, Section B',
    commandPostLocation: 'Main Control Room, Level 2',
    eventCoordinator: {
      name: 'Sarah Ncube',
      phone: '+263 77 123 4567',
    },
    incidentCount: 3,
    activeIncidents: 1,
    completedIncidents: 2,
  },
  {
    id: 'EVT-2024-002',
    eventName: 'Harare Marathon 2026',
    eventType: 'Sports - Marathon',
    location: 'City Center Route',
    address: 'Start: Heroes Acre, Finish: Zimbabwe Grounds',
    startDate: '2026-01-22T06:00:00Z',
    endDate: '2026-01-22T12:00:00Z',
    status: 'upcoming',
    description: 'Annual city marathon - 5,000 runners expected',
    expectedAttendees: 5000,
    assignedAmbulances: [
      {
        ambulanceId: 'AMB-015',
        callSign: 'MARS-15',
        type: 'als',
        crew: [
          { id: 'driver-001', name: 'David Mutasa', role: 'driver' },
          { id: 'para-009', name: 'Grace Moyo', role: 'paramedic' },
        ],
      },
    ],
    assignedBy: 'Michael Banda',
    assignedAt: '2026-01-18T14:00:00Z',
    medicalTentLocation: 'Zimbabwe Grounds - Finish Line',
    commandPostLocation: 'Mobile Command Unit',
    eventCoordinator: {
      name: 'John Sibanda',
      phone: '+263 77 234 5678',
    },
    incidentCount: 0,
    activeIncidents: 0,
    completedIncidents: 0,
  },
  {
    id: 'EVT-2024-003',
    eventName: 'HIFA Festival - Day 2',
    eventType: 'Concert - Festival',
    location: 'Harare Gardens',
    address: 'Harare Gardens, Central Harare',
    startDate: '2026-01-25T10:00:00Z',
    endDate: '2026-01-25T23:00:00Z',
    status: 'upcoming',
    description: 'Multi-stage arts festival - 15,000 attendees per day',
    expectedAttendees: 15000,
    assignedAmbulances: [
      {
        ambulanceId: 'AMB-015',
        callSign: 'MARS-15',
        type: 'als',
        crew: [
          { id: 'driver-001', name: 'David Mutasa', role: 'driver' },
          { id: 'para-010', name: 'Thomas Nyoni', role: 'paramedic' },
        ],
      },
    ],
    assignedBy: 'Michael Banda',
    assignedAt: '2026-01-17T09:00:00Z',
    medicalTentLocation: 'North Entrance',
    eventCoordinator: {
      name: 'Linda Chihota',
      phone: '+263 77 345 6789',
    },
    incidentCount: 0,
    activeIncidents: 0,
    completedIncidents: 0,
  },
  {
    id: 'EVT-2024-004',
    eventName: 'Independence Day Celebrations',
    eventType: 'Public Event',
    location: 'National Sports Stadium',
    address: '3 Borrowdale Rd, Harare',
    startDate: '2026-01-18T08:00:00Z',
    endDate: '2026-01-18T16:00:00Z',
    status: 'completed',
    description: 'National holiday celebrations - 40,000 attendees',
    expectedAttendees: 40000,
    assignedAmbulances: [
      {
        ambulanceId: 'AMB-015',
        callSign: 'MARS-15',
        type: 'als',
        crew: [
          { id: 'driver-001', name: 'David Mutasa', role: 'driver' },
          { id: 'para-007', name: 'Patrick Mpofu', role: 'paramedic' },
        ],
      },
    ],
    assignedBy: 'Michael Banda',
    assignedAt: '2026-01-15T10:00:00Z',
    medicalTentLocation: 'South Gate Medical Post',
    incidentCount: 5,
    activeIncidents: 0,
    completedIncidents: 5,
  },
];

const statusConfig: Record<EventStatus, { label: string; color: string; bgColor: string }> = {
  upcoming: { label: 'Upcoming', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  active: { label: 'Active Now', color: 'text-green-700', bgColor: 'bg-green-100' },
  completed: { label: 'Completed', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  cancelled: { label: 'Cancelled', color: 'text-red-700', bgColor: 'bg-red-100' },
};

export function EventsList() {
  const [selectedEvent, setSelectedEvent] = useState<DriverEvent | null>(null);
  const [statusFilter, setStatusFilter] = useState<EventStatus | 'all'>('all');

  const filteredEvents = statusFilter === 'all' 
    ? mockDriverEvents 
    : mockDriverEvents.filter(event => event.status === statusFilter);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
  };

  const getEventStats = (event: DriverEvent) => {
    if (event.status === 'active' && event.activeIncidents! > 0) {
      return (
        <div className="flex items-center gap-1.5 text-red-600">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm font-medium">{event.activeIncidents} Active</span>
        </div>
      );
    } else if (event.incidentCount! > 0) {
      return (
        <span className="text-sm text-gray-600">{event.incidentCount} incidents</span>
      );
    }
    return null;
  };

  if (selectedEvent) {
    return (
      <EventDetail 
        event={selectedEvent} 
        onBack={() => setSelectedEvent(null)} 
      />
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-4 py-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Event Coverage</h1>
            <p className="text-sm text-gray-600">Your assigned events</p>
          </div>
          <Badge variant="outline" className="px-3 py-1">
            MARS-15
          </Badge>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-500" />
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as EventStatus | 'all')}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Events</SelectItem>
              <SelectItem value="active">Active Now</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-gray-600 ml-auto">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
          </span>
        </div>
      </div>

      {/* Events List */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        {filteredEvents.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Calendar className="h-12 w-12 text-gray-400 mb-3" />
              <p className="text-gray-600 font-medium mb-1">No events found</p>
              <p className="text-sm text-gray-500">
                {statusFilter === 'all' 
                  ? 'You have no assigned events' 
                  : `No ${statusFilter} events`}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredEvents.map((event) => (
            <Card 
              key={event.id}
              className="cursor-pointer hover:shadow-md transition-shadow active:scale-[0.99]"
              onClick={() => setSelectedEvent(event)}
            >
              <CardContent className="p-4">
                {/* Header Row */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {event.eventName}
                      </h3>
                      <Badge 
                        className={`${statusConfig[event.status].bgColor} ${statusConfig[event.status].color} flex-shrink-0`}
                      >
                        {statusConfig[event.status].label}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{event.eventType}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0 ml-2" />
                </div>

                {/* Location */}
                <div className="flex items-start gap-2 mb-3">
                  <MapPin className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-700">{event.location}</p>
                    <p className="text-xs text-gray-500 truncate">{event.address}</p>
                  </div>
                </div>

                {/* Time */}
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    {formatDate(event.startDate)}
                  </span>
                </div>

                {/* Crew */}
                <div className="flex items-center gap-2 mb-3">
                  <Users className="h-4 w-4 text-gray-500 flex-shrink-0" />
                  <div className="flex flex-wrap gap-1">
                    {event.assignedAmbulances[0].crew.map((member, idx) => (
                      <span key={member.id} className="text-sm text-gray-700">
                        {member.name}{idx < event.assignedAmbulances[0].crew.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Stats */}
                {getEventStats(event) && (
                  <div className="pt-3 border-t">
                    {getEventStats(event)}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Active Event Quick Access - Pinned at bottom */}
      {mockDriverEvents.some(e => e.status === 'active') && (
        <div className="bg-white border-t px-4 py-3 shadow-lg">
          <Button 
            className="w-full bg-red-600 hover:bg-red-700 text-white h-12"
            onClick={() => {
              const activeEvent = mockDriverEvents.find(e => e.status === 'active');
              if (activeEvent) setSelectedEvent(activeEvent);
            }}
          >
            <AlertCircle className="h-5 w-5 mr-2" />
            Active Event - Quick Access
          </Button>
        </div>
      )}
    </div>
  );
}
