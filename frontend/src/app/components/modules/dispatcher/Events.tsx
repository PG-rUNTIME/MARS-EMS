import { useState, useEffect } from 'react';
import { ScheduleEventForm } from '@/app/components/modules/dispatcher/ScheduleEventForm';
import type { Event } from '@/app/utils/mockData';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Ambulance,
  Trophy,
  Music,
  Building,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const EVENTS_STORAGE_KEY = 'mars_ems_events';

export function Events() {
  const [events, setEvents] = useState<Event[]>(() => {
    try {
      const stored = localStorage.getItem(EVENTS_STORAGE_KEY);
      return stored ? (JSON.parse(stored) as Event[]) : [];
    } catch {
      return [];
    }
  });
  const [activeTab, setActiveTab] = useState('upcoming');
  const [showScheduleForm, setShowScheduleForm] = useState(false);

  // Persist events to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
  }, [events]);

  const upcomingEvents = events.filter(e => e.status === 'scheduled');
  const activeEvents = events.filter(e => e.status === 'active');
  const completedEvents = events.filter(e => e.status === 'completed');

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'sports':    return <Trophy className="h-4 w-4" />;
      case 'concert':   return <Music className="h-4 w-4" />;
      case 'corporate': return <Building className="h-4 w-4" />;
      default:          return <Calendar className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'sports':    return 'bg-blue-100 text-blue-800';
      case 'concert':   return 'bg-purple-100 text-purple-800';
      case 'corporate': return 'bg-green-100 text-green-800';
      case 'public':    return 'bg-orange-100 text-orange-800';
      default:          return 'bg-gray-100 text-gray-800';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high':   return 'bg-red-100 text-red-800 border-red-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':    return 'bg-green-100 text-green-800 border-green-300';
      default:       return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'active':    return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      default:          return 'bg-gray-100 text-gray-800';
    }
  };

  const EventCard = ({ event }: { event: Event }) => (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge className={getTypeColor(event.type)}>
                <span className="flex items-center gap-1">
                  {getTypeIcon(event.type)}
                  {event.type.toUpperCase()}
                </span>
              </Badge>
              <Badge className={getRiskColor(event.riskLevel)} variant="outline">
                {event.riskLevel.toUpperCase()} RISK
              </Badge>
              <Badge className={getStatusColor(event.status)}>
                {event.status.toUpperCase()}
              </Badge>
            </div>
            <CardTitle className="text-lg">{event.name}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2 text-gray-600">
            <Calendar className="h-4 w-4" />
            <span>{new Date(event.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <Clock className="h-4 w-4" />
            <span>{event.time}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <MapPin className="h-4 w-4" />
            <span>{event.location}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <Users className="h-4 w-4" />
            <span>{event.expectedAttendance.toLocaleString()} expected</span>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          <div>
            <p className="text-xs text-gray-500 font-medium mb-2">ASSIGNED UNITS</p>
            <div className="flex flex-wrap gap-2">
              {event.assignedUnits.map((unit: string, idx: number) => (
                <Badge key={idx} variant="outline" className="bg-blue-50 text-blue-800">
                  <Ambulance className="h-3 w-3 mr-1" />
                  {unit}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-500 font-medium mb-2">ASSIGNED CREW ({event.assignedCrew.length})</p>
            <div className="flex flex-wrap gap-1">
              {event.assignedCrew.map((crew: string, idx: number) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  {crew}
                </Badge>
              ))}
            </div>
          </div>

          <div className="border-t pt-3 text-xs text-gray-600">
            <div className="flex items-center justify-between">
              <span>Contact: {event.contactPerson}</span>
              <span className="font-mono">{event.contactPhone}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button size="sm" variant="outline" className="flex-1">
            View Details
          </Button>
          {event.status === 'scheduled' && (
            <Button size="sm" className="flex-1 bg-blue-600 hover:bg-blue-700">
              Modify Assignment
            </Button>
          )}
          {event.status === 'active' && (
            <Button size="sm" className="flex-1 bg-green-600 hover:bg-green-700">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              Monitor
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Event Coverage</h1>
          <p className="text-gray-600 mt-1">Manage ambulance and crew assignments for events</p>
        </div>
        <Button className="bg-red-600 hover:bg-red-700" onClick={() => setShowScheduleForm(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Schedule Event Coverage
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Upcoming Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              <span className="text-2xl font-bold">{upcomingEvents.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Now</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold text-green-600">{activeEvents.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Units Deployed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Ambulance className="h-5 w-5 text-purple-600" />
              <span className="text-2xl font-bold">
                {events.reduce((acc, e) => acc + e.assignedUnits.length, 0)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Crew Assigned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-orange-600" />
              <span className="text-2xl font-bold">
                {events.reduce((acc, e) => acc + e.assignedCrew.length, 0)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="upcoming">
            Upcoming ({upcomingEvents.length})
          </TabsTrigger>
          <TabsTrigger value="active">
            Active ({activeEvents.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedEvents.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-6">
          {upcomingEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No upcoming events scheduled</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="active" className="mt-6">
          {activeEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No events currently active</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-6">
          {completedEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No completed events</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Schedule Event Form */}
      <ScheduleEventForm
        open={showScheduleForm}
        onClose={() => setShowScheduleForm(false)}
        onSubmit={(newEvent: Event) => {
          setEvents(prev => [newEvent, ...prev]);
          setShowScheduleForm(false);
        }}
      />
    </div>
  );
}
