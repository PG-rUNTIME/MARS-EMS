import { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Trophy,
  Music,
  Building2,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { events, type Event } from '@/app/utils/mockData';

interface EventSelectorProps {
  onSelectEvent: (event: Event) => void;
  onBack: () => void;
  selectedEvent: Event | null;
}

export function EventSelector({ onSelectEvent, onBack, selectedEvent }: EventSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'sports':
        return <Trophy className="h-4 w-4" />;
      case 'concert':
        return <Music className="h-4 w-4" />;
      case 'corporate':
        return <Building2 className="h-4 w-4" />;
      default:
        return <Calendar className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'sports':
        return 'bg-blue-100 text-blue-800';
      case 'concert':
        return 'bg-purple-100 text-purple-800';
      case 'corporate':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-orange-100 text-orange-800';
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-green-100 text-green-800 border-green-300';
    }
  };

  const filteredEvents = events.filter(event => 
    (event.status === 'scheduled' || event.status === 'active') &&
    (event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     event.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
     event.type.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-amber-600" />
          Select Event
        </CardTitle>
        <CardDescription>Choose an event that has been scheduled by the dispatcher for inventory coverage</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search events by name, location, or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {/* Filter by status */}
          <div className="flex gap-2">
            <Badge variant="outline" className="bg-blue-50 text-blue-800">
              Scheduled & Active Events
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto">
            {filteredEvents.map((event) => (
              <button
                key={event.id}
                onClick={() => onSelectEvent(event)}
                className={`p-4 border-2 rounded-lg text-left transition-all ${
                  selectedEvent?.id === event.id
                    ? 'border-red-600 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <Badge className={getTypeColor(event.type)}>
                        <span className="flex items-center gap-1">
                          {getTypeIcon(event.type)}
                          {event.type.toUpperCase()}
                        </span>
                      </Badge>
                      <Badge className={getRiskColor(event.riskLevel)} variant="outline">
                        {event.riskLevel.toUpperCase()} RISK
                      </Badge>
                    </div>
                    <h3 className="font-bold text-base mb-1">{event.name}</h3>
                  </div>
                  
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{new Date(event.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{event.time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{event.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{event.expectedAttendance.toLocaleString()} attendees</span>
                    </div>
                  </div>

                  <div className="border-t pt-2 text-xs text-gray-500">
                    <div className="flex flex-col gap-1">
                      <span>Contact: {event.contactPerson}</span>
                      <span className="font-mono">{event.contactPhone}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {filteredEvents.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No scheduled events found</p>
              <p className="text-sm text-gray-400 mt-1">
                Events must be created by dispatchers before inventory can be assigned
              </p>
            </div>
          )}
          
          <div className="flex justify-between pt-4 border-t">
            <Button variant="outline" onClick={onBack}>
              Back
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
