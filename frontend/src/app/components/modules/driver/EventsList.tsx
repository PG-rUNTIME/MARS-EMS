import { Calendar, MapPin, Users, Clock, AlertCircle, ChevronRight, Filter } from 'lucide-react';
import { useRole } from '@/app/contexts/RoleContext';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { EventDetail } from './EventDetail';
import type { DriverEvent, EventStatus } from '@/app/types/driverEvents';

const mockDriverEvents: DriverEvent[] = [];

const statusConfig: Record<EventStatus, { label: string; color: string; bgColor: string }> = {
  upcoming: { label: 'Upcoming', color: 'text-blue-700', bgColor: 'bg-blue-100' },
  active: { label: 'Active Now', color: 'text-green-700', bgColor: 'bg-green-100' },
  completed: { label: 'Completed', color: 'text-gray-700', bgColor: 'bg-gray-100' },
  cancelled: { label: 'Cancelled', color: 'text-red-700', bgColor: 'bg-red-100' },
};

export function EventsList() {
  const { currentUser } = useRole();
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
          {currentUser?.name && (
            <Badge variant="outline" className="px-3 py-1">
              {currentUser.name}
            </Badge>
          )}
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
