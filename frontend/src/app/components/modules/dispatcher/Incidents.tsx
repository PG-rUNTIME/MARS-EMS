import { useState, useMemo } from 'react';
import { useAppState } from '@/app/contexts/AppStateContext';
import { createIncident } from '@/app/services/incidents';
import {
  Search,
  Filter,
  Plus,
  Clock,
  MapPin,
  Phone,
  User,
  Ambulance,
  AlertTriangle,
  CheckCircle2,
  Navigation,
  ArrowRight,
  FileText,
  X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { NewIncidentForm } from '@/app/components/modules/dispatcher/NewIncidentForm';

interface Incident {
  id: string;
  callReceived: string;
  type: string;
  priority: 'critical' | 'urgent' | 'routine';
  status: 'new' | 'dispatched' | 'en_route' | 'on_scene' | 'transporting' | 'handed_over' | 'closed';
  caller: {
    name: string;
    phone: string;
    relationship?: string;
  };
  location: {
    address: string;
    coordinates?: string;
    landmark?: string;
  };
  patient?: {
    name?: string;
    age?: number;
    gender?: string;
  };
  assignedUnit?: string;
  assignedCrew?: string[];
  timeline: TimelineEvent[];
  notes?: string;
}

interface TimelineEvent {
  timestamp: string;
  event: string;
  user: string;
}

const mockIncidents: Incident[] = [
  {
    id: 'INC-2026-001',
    callReceived: '2026-01-16 14:23:15',
    type: 'Cardiac Arrest',
    priority: 'critical',
    status: 'dispatched',
    caller: {
      name: 'Peter Moyo',
      phone: '+263 77 123 4567',
      relationship: 'Son',
    },
    location: {
      address: '45 Borrowdale Road, Borrowdale, Harare',
      landmark: 'Near Borrowdale Shopping Centre',
    },
    patient: {
      name: 'John Moyo',
      age: 68,
      gender: 'Male',
    },
    assignedUnit: 'MARS-02',
    assignedCrew: ['Dr. Tendai C.', 'EMT Sarah K.'],
    timeline: [
      { timestamp: '14:23:15', event: 'Call received', user: 'Dispatcher M. Banda' },
      { timestamp: '14:23:45', event: 'Unit MARS-02 dispatched', user: 'Dispatcher M. Banda' },
      { timestamp: '14:24:30', event: 'Unit en route', user: 'MARS-02 Crew' },
    ],
    notes: 'Patient unconscious, CPR in progress by family',
  },
  {
    id: 'INC-2026-002',
    callReceived: '2026-01-16 13:45:22',
    type: 'Motor Vehicle Accident',
    priority: 'urgent',
    status: 'on_scene',
    caller: {
      name: 'ZRP Traffic Police',
      phone: '+263 24 123 456',
    },
    location: {
      address: 'Samora Machel Avenue, Harare CBD',
      landmark: 'Near Travel Plaza',
    },
    assignedUnit: 'MARS-03',
    assignedCrew: ['Lead James S.', 'Paramedic Grace T.'],
    timeline: [
      { timestamp: '13:45:22', event: 'Call received', user: 'Dispatcher M. Banda' },
      { timestamp: '13:46:00', event: 'Unit MARS-03 dispatched', user: 'Dispatcher M. Banda' },
      { timestamp: '13:49:15', event: 'Unit arrived on scene', user: 'MARS-03 Crew' },
      { timestamp: '13:52:00', event: 'Patient assessment complete', user: 'Lead James S.' },
    ],
    notes: '2 vehicle collision, 3 patients, 1 critical',
  },
  {
    id: 'INC-2026-003',
    callReceived: '2026-01-16 12:15:30',
    type: 'Patient Transfer',
    priority: 'routine',
    status: 'closed',
    caller: {
      name: 'Dr. Ncube',
      phone: '+263 24 252 511',
    },
    location: {
      address: 'Parirenyatwa Hospital, Harare',
    },
    patient: {
      name: 'Mary Sithole',
      age: 45,
      gender: 'Female',
    },
    assignedUnit: 'MARS-01',
    assignedCrew: ['Paramedic John N.', 'EMT Lisa M.'],
    timeline: [
      { timestamp: '12:15:30', event: 'Call received', user: 'Dispatcher M. Banda' },
      { timestamp: '12:20:00', event: 'Unit MARS-01 dispatched', user: 'Dispatcher M. Banda' },
      { timestamp: '12:35:00', event: 'Patient loaded', user: 'MARS-01 Crew' },
      { timestamp: '13:05:00', event: 'Patient delivered to Avenues Clinic', user: 'MARS-01 Crew' },
      { timestamp: '13:10:00', event: 'Incident closed', user: 'Dispatcher M. Banda' },
    ],
  },
];

// Map AppStateContext Incident → local Incident shape for display
function toDisplayIncident(inc: any): Incident {
  const locationAddress =
    typeof inc.location === 'string'
      ? inc.location
      : inc.location?.address ?? '';
  const locationLandmark =
    typeof inc.location === 'object' ? inc.location?.landmark : undefined;

  const callerName =
    typeof inc.caller === 'string'
      ? inc.caller
      : inc.caller?.name ?? '';
  const callerPhone =
    typeof inc.caller === 'string' ? '' : inc.caller?.phone ?? '';
  const callerRelationship =
    typeof inc.caller === 'object' ? inc.caller?.relationship : undefined;

  // Normalise priority: API may return 'medium'/'high' but this tab uses 'critical'/'urgent'/'routine'
  let priority: Incident['priority'] = 'routine';
  if (inc.priority === 'critical') priority = 'critical';
  else if (inc.priority === 'urgent' || inc.priority === 'high') priority = 'urgent';

  // Normalise status
  const statusMap: Record<string, Incident['status']> = {
    new: 'new',
    incoming: 'new',
    dispatched: 'dispatched',
    en_route: 'en_route',
    on_scene: 'on_scene',
    transporting: 'transporting',
    at_hospital: 'handed_over',
    completed: 'closed',
    cancelled: 'closed',
  };
  const status: Incident['status'] = statusMap[inc.status] ?? 'new';

  return {
    id: inc.id,
    callReceived: inc.callTime ?? inc.callReceived ?? new Date().toISOString(),
    type: inc.type ?? '',
    priority,
    status,
    caller: { name: callerName, phone: callerPhone, relationship: callerRelationship },
    location: { address: locationAddress, landmark: locationLandmark },
    patient: inc.patient ?? inc.patientInfo,
    assignedUnit: inc.assignedAmbulance ?? inc.assignedUnit ?? undefined,
    assignedCrew: Array.isArray(inc.crew) ? inc.crew : inc.assignedCrew,
    timeline: Array.isArray(inc.timeline) ? inc.timeline : [],
    notes: inc.notes ?? inc.emergencyCallSummary ?? undefined,
  };
}

export function Incidents() {
  const { incidents: contextIncidents, addIncident } = useAppState();
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [showNewIncident, setShowNewIncident] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  // Map context incidents (API shape) to the local display shape
  const incidents: Incident[] = useMemo(
    () => contextIncidents.map(toDisplayIncident),
    [contextIncidents]
  );

  const filteredIncidents = incidents.filter(incident => {
    const matchesSearch = searchQuery === '' ||
      incident.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.location.address.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || incident.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || incident.priority === filterPriority;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'urgent':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'routine':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-red-100 text-red-800';
      case 'dispatched':
        return 'bg-yellow-100 text-yellow-800';
      case 'en_route':
        return 'bg-blue-100 text-blue-800';
      case 'on_scene':
        return 'bg-purple-100 text-purple-800';
      case 'transporting':
        return 'bg-indigo-100 text-indigo-800';
      case 'handed_over':
        return 'bg-teal-100 text-teal-800';
      case 'closed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'new':
        return <AlertTriangle className="h-4 w-4" />;
      case 'dispatched':
      case 'en_route':
        return <Navigation className="h-4 w-4" />;
      case 'on_scene':
      case 'transporting':
        return <Ambulance className="h-4 w-4" />;
      case 'handed_over':
      case 'closed':
        return <CheckCircle2 className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Incident Management</h1>
          <p className="text-gray-600 mt-1">Track and manage all emergency incidents</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            onClick={() => setShowNewIncident(true)} 
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            <Phone className="h-4 w-4 mr-2" />
            NEW CALL
          </Button>
          <Button 
            variant="outline"
            className="bg-white border-gray-300"
          >
            <MapPin className="h-4 w-4 mr-2" />
            MAP VIEW
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <span className="text-2xl font-bold">{incidents.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Critical</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-2xl font-bold text-red-600">
                {incidents.filter(i => i.priority === 'critical' && i.status !== 'closed').length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Ambulance className="h-5 w-5 text-orange-600" />
              <span className="text-2xl font-bold text-orange-600">
                {incidents.filter(i => i.status !== 'closed').length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold text-green-600">
                {incidents.filter(i => i.status === 'closed').length}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by ID, type, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="dispatched">Dispatched</SelectItem>
                <SelectItem value="en_route">En Route</SelectItem>
                <SelectItem value="on_scene">On Scene</SelectItem>
                <SelectItem value="transporting">Transporting</SelectItem>
                <SelectItem value="handed_over">Handed Over</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="routine">Routine</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Incidents Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Incident ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Time</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Priority</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Location</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Assigned Unit</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredIncidents.map((incident) => (
                  <tr key={incident.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-mono font-semibold text-sm text-gray-900">{incident.id}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{new Date(incident.callReceived).toLocaleTimeString('en-GB')}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-gray-900">{incident.type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`${getPriorityColor(incident.priority)} border font-semibold`}>
                        {incident.priority.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2 max-w-xs">
                        <MapPin className="h-3.5 w-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-600">{incident.location.address}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={getStatusColor(incident.status)}>
                        <span className="flex items-center gap-1">
                          {getStatusIcon(incident.status)}
                          {incident.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {incident.assignedUnit ? (
                        <div className="flex items-center gap-2 text-sm">
                          <Ambulance className="h-3.5 w-3.5 text-blue-600" />
                          <span className="font-medium text-blue-600">{incident.assignedUnit}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedIncident(incident);
                          setShowDetails(true);
                        }}
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredIncidents.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No incidents found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Incident Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <span>Incident Details</span>
              {selectedIncident && (
                <>
                  <Badge className={getPriorityColor(selectedIncident.priority)}>
                    {selectedIncident.priority.toUpperCase()}
                  </Badge>
                  <Badge className={getStatusColor(selectedIncident.status)}>
                    {selectedIncident.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedIncident?.id} • {selectedIncident && new Date(selectedIncident.callReceived).toLocaleString()}
            </DialogDescription>
          </DialogHeader>

          {selectedIncident && (
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Incident Type</Label>
                    <p className="font-medium">{selectedIncident.type}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Call Received</Label>
                    <p className="font-medium">{new Date(selectedIncident.callReceived).toLocaleString()}</p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-3">Caller Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-gray-500">Name</Label>
                      <p className="font-medium">{selectedIncident.caller.name}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-gray-500">Phone</Label>
                      <p className="font-medium">{selectedIncident.caller.phone}</p>
                    </div>
                    {selectedIncident.caller.relationship && (
                      <div>
                        <Label className="text-xs text-gray-500">Relationship</Label>
                        <p className="font-medium">{selectedIncident.caller.relationship}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-3">Location</h3>
                  <div className="space-y-2">
                    <div>
                      <Label className="text-xs text-gray-500">Address</Label>
                      <p className="font-medium">{selectedIncident.location.address}</p>
                    </div>
                    {selectedIncident.location.landmark && (
                      <div>
                        <Label className="text-xs text-gray-500">Landmark</Label>
                        <p className="font-medium">{selectedIncident.location.landmark}</p>
                      </div>
                    )}
                  </div>
                </div>

                {selectedIncident.patient && (
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-3">Patient Information</h3>
                    <div className="grid grid-cols-3 gap-4">
                      {selectedIncident.patient.name && (
                        <div>
                          <Label className="text-xs text-gray-500">Name</Label>
                          <p className="font-medium">{selectedIncident.patient.name}</p>
                        </div>
                      )}
                      {selectedIncident.patient.age && (
                        <div>
                          <Label className="text-xs text-gray-500">Age</Label>
                          <p className="font-medium">{selectedIncident.patient.age}</p>
                        </div>
                      )}
                      {selectedIncident.patient.gender && (
                        <div>
                          <Label className="text-xs text-gray-500">Gender</Label>
                          <p className="font-medium">{selectedIncident.patient.gender}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {selectedIncident.assignedUnit && (
                  <div className="border-t pt-4">
                    <h3 className="font-semibold mb-3">Assigned Resources</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-gray-500">Unit</Label>
                        <p className="font-medium flex items-center gap-2">
                          <Ambulance className="h-4 w-4 text-blue-600" />
                          {selectedIncident.assignedUnit}
                        </p>
                      </div>
                      {selectedIncident.assignedCrew && (
                        <div>
                          <Label className="text-xs text-gray-500">Crew</Label>
                          <p className="font-medium">{selectedIncident.assignedCrew.join(', ')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="timeline" className="space-y-3 mt-4">
                <div className="space-y-4">
                  {selectedIncident.timeline.map((event, index) => (
                    <div key={index} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-3 rounded-full bg-blue-600" />
                        {index < selectedIncident.timeline.length - 1 && (
                          <div className="flex-1 w-0.5 bg-gray-200 min-h-[2rem]" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-sm font-semibold">{event.timestamp}</span>
                          <ArrowRight className="h-3 w-3 text-gray-400" />
                          <span className="text-sm text-gray-600">{event.user}</span>
                        </div>
                        <p className="text-sm font-medium">{event.event}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="notes" className="mt-4">
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm">{selectedIncident.notes || 'No additional notes'}</p>
                </div>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetails(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Incident Form */}
      <NewIncidentForm
        open={showNewIncident}
        onClose={() => setShowNewIncident(false)}
        onSubmit={async (formData: any) => {
          try {
            const created = await createIncident({
              type: formData.type,
              priority: formData.priority,
              location: { address: formData.location?.address ?? formData.address ?? '' },
              patientInfo: formData.patient ?? {},
              description: formData.emergencyCallSummary || '',
              notes: formData.notes || '',
              status: 'incoming',
              callTime: new Date().toISOString(),
              assignedAmbulance: null,
              crew: [],
              timeline: [],
            } as any);
            addIncident(created);
          } catch {
            // API unreachable — incident not persisted
          }
          setShowNewIncident(false);
        }}
      />
    </div>
  );
}