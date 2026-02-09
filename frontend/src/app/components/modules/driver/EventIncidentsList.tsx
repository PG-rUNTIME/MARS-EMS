import { 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  MapPin,
  Filter,
  FileText,
  TrendingUp,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import type { DriverEvent, EventIncident, EventIncidentStatus, EventIncidentPriority } from '@/app/types/driverEvents';

interface EventIncidentsListProps {
  event: DriverEvent;
  onBack: () => void;
}

// Mock event incidents data
const mockEventIncidents: EventIncident[] = [
  {
    id: 'INC-EVT-2024-001',
    eventId: 'EVT-2024-001',
    eventName: 'National Stadium Soccer Final',
    type: 'heat-exhaustion',
    priority: 'medium',
    status: 'on-scene',
    description: 'Male spectator feeling dizzy and nauseous in Section B',
    locationWithinEvent: 'Section B, Row 15, Seat 22',
    occurredAt: '2026-01-20T15:30:00Z',
    reportedAt: '2026-01-20T15:32:00Z',
    reportedBy: {
      id: 'driver-001',
      name: 'David Mutasa',
      role: 'driver',
    },
    ambulanceId: 'AMB-015',
    ambulanceCallSign: 'MARS-15',
    driverId: 'driver-001',
    confirmedByDispatch: true,
    confirmedBy: 'Michael Banda',
    confirmedAt: '2026-01-20T15:33:00Z',
    pcrCompleted: false,
    transportRequired: false,
    createdAt: '2026-01-20T15:32:00Z',
    updatedAt: '2026-01-20T15:35:00Z',
  },
  {
    id: 'INC-EVT-2024-002',
    eventId: 'EVT-2024-001',
    eventName: 'National Stadium Soccer Final',
    type: 'minor-injury',
    priority: 'low',
    status: 'completed',
    description: 'Child with scraped knee from fall on stairs',
    locationWithinEvent: 'East Gate Stairwell',
    occurredAt: '2026-01-20T14:45:00Z',
    reportedAt: '2026-01-20T14:46:00Z',
    completedAt: '2026-01-20T15:00:00Z',
    reportedBy: {
      id: 'driver-001',
      name: 'David Mutasa',
      role: 'driver',
    },
    ambulanceId: 'AMB-015',
    ambulanceCallSign: 'MARS-15',
    driverId: 'driver-001',
    patientName: 'Tanya Moyo',
    patientAge: 8,
    patientGender: 'female',
    confirmedByDispatch: true,
    confirmedBy: 'Michael Banda',
    confirmedAt: '2026-01-20T14:47:00Z',
    pcrCompleted: true,
    pcrId: 'PCR-2024-089',
    transportRequired: false,
    createdAt: '2026-01-20T14:46:00Z',
    updatedAt: '2026-01-20T15:00:00Z',
  },
  {
    id: 'INC-EVT-2024-003',
    eventId: 'EVT-2024-001',
    eventName: 'National Stadium Soccer Final',
    type: 'cardiac-arrest',
    priority: 'critical',
    status: 'completed',
    description: 'Elderly male collapsed, unresponsive',
    locationWithinEvent: 'VIP Section, Near Refreshments',
    occurredAt: '2026-01-20T16:15:00Z',
    reportedAt: '2026-01-20T16:15:30Z',
    completedAt: '2026-01-20T17:05:00Z',
    reportedBy: {
      id: 'driver-001',
      name: 'David Mutasa',
      role: 'driver',
    },
    ambulanceId: 'AMB-015',
    ambulanceCallSign: 'MARS-15',
    driverId: 'driver-001',
    patientName: 'George Sibanda',
    patientAge: 67,
    patientGender: 'male',
    confirmedByDispatch: true,
    confirmedBy: 'Michael Banda',
    confirmedAt: '2026-01-20T16:16:00Z',
    pcrCompleted: true,
    pcrId: 'PCR-2024-090',
    transportRequired: true,
    destinationHospital: 'Parirenyatwa Hospital',
    createdAt: '2026-01-20T16:15:30Z',
    updatedAt: '2026-01-20T17:05:00Z',
  },
];

const statusConfig: Record<EventIncidentStatus, { 
  label: string; 
  color: string; 
  bgColor: string; 
  icon: typeof AlertCircle;
}> = {
  reported: { 
    label: 'Reported', 
    color: 'text-yellow-700', 
    bgColor: 'bg-yellow-100',
    icon: Clock,
  },
  confirmed: { 
    label: 'Confirmed', 
    color: 'text-blue-700', 
    bgColor: 'bg-blue-100',
    icon: CheckCircle2,
  },
  'en-route': { 
    label: 'En Route', 
    color: 'text-purple-700', 
    bgColor: 'bg-purple-100',
    icon: TrendingUp,
  },
  'on-scene': { 
    label: 'On Scene', 
    color: 'text-orange-700', 
    bgColor: 'bg-orange-100',
    icon: AlertCircle,
  },
  'patient-loaded': { 
    label: 'Patient Loaded', 
    color: 'text-indigo-700', 
    bgColor: 'bg-indigo-100',
    icon: CheckCircle2,
  },
  transporting: { 
    label: 'Transporting', 
    color: 'text-blue-700', 
    bgColor: 'bg-blue-100',
    icon: TrendingUp,
  },
  'at-hospital': { 
    label: 'At Hospital', 
    color: 'text-teal-700', 
    bgColor: 'bg-teal-100',
    icon: MapPin,
  },
  completed: { 
    label: 'Completed', 
    color: 'text-green-700', 
    bgColor: 'bg-green-100',
    icon: CheckCircle2,
  },
  cancelled: { 
    label: 'Cancelled', 
    color: 'text-gray-700', 
    bgColor: 'bg-gray-100',
    icon: AlertCircle,
  },
};

const priorityConfig: Record<EventIncidentPriority, { color: string; bgColor: string }> = {
  critical: { color: 'text-red-700', bgColor: 'bg-red-100' },
  high: { color: 'text-orange-700', bgColor: 'bg-orange-100' },
  medium: { color: 'text-yellow-700', bgColor: 'bg-yellow-100' },
  low: { color: 'text-green-700', bgColor: 'bg-green-100' },
};

const incidentTypeLabels: Record<string, string> = {
  'medical-emergency': 'Medical Emergency',
  'cardiac-arrest': 'Cardiac Arrest',
  'breathing-difficulty': 'Breathing Difficulty',
  'trauma': 'Trauma',
  'minor-injury': 'Minor Injury',
  'heat-exhaustion': 'Heat Exhaustion',
  'dehydration': 'Dehydration',
  'allergic-reaction': 'Allergic Reaction',
  'crowd-crush': 'Crowd Crush',
  'fall': 'Fall',
  'other': 'Other',
};

export function EventIncidentsList({ event, onBack }: EventIncidentsListProps) {
  const [statusFilter, setStatusFilter] = useState<EventIncidentStatus | 'all'>('all');
  
  const filteredIncidents = statusFilter === 'all' 
    ? mockEventIncidents 
    : mockEventIncidents.filter(inc => inc.status === statusFilter);

  const activeCount = mockEventIncidents.filter(inc => 
    !['completed', 'cancelled'].includes(inc.status)
  ).length;

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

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
            <h1 className="text-lg font-bold text-gray-900">Event Incidents</h1>
            <p className="text-sm text-gray-600 truncate">{event.eventName}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <div className="text-lg font-bold text-gray-900">
              {mockEventIncidents.length}
            </div>
            <div className="text-xs text-gray-600">Total</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-2 text-center">
            <div className="text-lg font-bold text-orange-600">
              {activeCount}
            </div>
            <div className="text-xs text-orange-700">Active</div>
          </div>
          <div className="bg-green-50 rounded-lg p-2 text-center">
            <div className="text-lg font-bold text-green-600">
              {mockEventIncidents.filter(i => i.status === 'completed').length}
            </div>
            <div className="text-xs text-green-700">Done</div>
          </div>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-500 flex-shrink-0" />
          <Select 
            value={statusFilter} 
            onValueChange={(value) => setStatusFilter(value as EventIncidentStatus | 'all')}
          >
            <SelectTrigger className="w-40 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Incidents</SelectItem>
              <SelectItem value="on-scene">On Scene</SelectItem>
              <SelectItem value="transporting">Transporting</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-gray-600 ml-auto">
            {filteredIncidents.length} {filteredIncidents.length === 1 ? 'incident' : 'incidents'}
          </span>
        </div>
      </div>

      {/* Incidents List */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        {filteredIncidents.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-12 w-12 text-gray-400 mb-3" />
              <p className="text-gray-600 font-medium mb-1">No incidents found</p>
              <p className="text-sm text-gray-500">
                {statusFilter === 'all' 
                  ? 'No incidents reported at this event' 
                  : `No ${statusFilter} incidents`}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredIncidents.map((incident) => {
            const StatusIcon = statusConfig[incident.status].icon;
            
            return (
              <Card 
                key={incident.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardContent className="p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-mono text-sm font-medium text-gray-900">
                          {incident.id}
                        </span>
                        <Badge 
                          className={`${priorityConfig[incident.priority].bgColor} ${priorityConfig[incident.priority].color} text-xs`}
                        >
                          {incident.priority.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-gray-700">
                        {incidentTypeLabels[incident.type]}
                      </p>
                    </div>
                    <Badge 
                      className={`${statusConfig[incident.status].bgColor} ${statusConfig[incident.status].color} flex-shrink-0`}
                    >
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {statusConfig[incident.status].label}
                    </Badge>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-gray-600 mb-3">
                    {incident.description}
                  </p>

                  {/* Location */}
                  <div className="flex items-start gap-2 mb-3">
                    <MapPin className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-gray-700">
                      {incident.locationWithinEvent}
                    </span>
                  </div>

                  {/* Patient Info */}
                  {incident.patientName && (
                    <div className="bg-gray-50 rounded-lg p-2 mb-3">
                      <p className="text-xs text-gray-600">Patient</p>
                      <p className="text-sm font-medium text-gray-900">
                        {incident.patientName}, {incident.patientAge}y, {incident.patientGender}
                      </p>
                    </div>
                  )}

                  {/* Transport */}
                  {incident.transportRequired && (
                    <div className="bg-blue-50 rounded-lg p-2 mb-3">
                      <p className="text-xs text-blue-700">Transport Required</p>
                      {incident.destinationHospital && (
                        <p className="text-sm font-medium text-blue-900">
                          → {incident.destinationHospital}
                        </p>
                      )}
                    </div>
                  )}

                  {/* PCR Status */}
                  {incident.pcrCompleted ? (
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle2 className="h-4 w-4" />
                      <span className="text-sm font-medium">PCR Completed</span>
                      {incident.pcrId && (
                        <span className="text-xs text-gray-500">({incident.pcrId})</span>
                      )}
                    </div>
                  ) : incident.status !== 'completed' && (
                    <div className="flex items-center gap-2 text-orange-600">
                      <FileText className="h-4 w-4" />
                      <span className="text-sm font-medium">PCR Pending</span>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 mt-3 border-t">
                    <div className="flex items-center gap-2 text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span className="text-xs">
                        {formatTimestamp(incident.reportedAt)}
                      </span>
                    </div>
                    {incident.confirmedByDispatch && (
                      <Badge variant="outline" className="text-xs">
                        <CheckCircle2 className="h-3 w-3 mr-1 text-green-600" />
                        Confirmed
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
