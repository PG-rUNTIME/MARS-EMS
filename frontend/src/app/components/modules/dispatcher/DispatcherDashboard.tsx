import { useState, useEffect } from 'react';
import {
  AlertCircle,
  Radio,
  Ambulance,
  MapPin,
  Clock,
  Users,
  TrendingUp,
  Navigation,
  Phone,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Map as MapIcon,
  X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { NewIncidentForm } from '@/app/components/modules/dispatcher/NewIncidentForm';
import { IncidentDetailsDialog } from '@/app/components/modules/dispatcher/IncidentDetailsDialog';
import type { Module } from '@/app/components/layout/Sidebar';

interface ActiveIncident {
  id: string;
  priority: 'critical' | 'urgent' | 'routine';
  type: string;
  location: string;
  status: 'new' | 'dispatched' | 'en_route' | 'on_scene' | 'transporting' | 'completed';
  crew?: string;
  ambulance?: string;
  elapsed: string;
  caller: string;
  distance?: string;
}

interface AmbulanceStatus {
  id: string;
  callSign: string;
  status: 'available' | 'dispatched' | 'on_scene' | 'transporting' | 'offline';
  location: string;
  crew: string[];
  eta?: string;
  currentIncident?: string;
}

const mockIncidents: ActiveIncident[] = [
  {
    id: 'INC-2026-001',
    priority: 'critical',
    type: 'Cardiac Arrest',
    location: 'Borrowdale, Harare',
    status: 'new',
    elapsed: '00:47',
    caller: 'Peter Moyo',
    distance: '3.2 km',
  },
  {
    id: 'INC-2026-002',
    priority: 'urgent',
    type: 'Motor Vehicle Accident',
    location: 'Samora Machel Ave',
    status: 'dispatched',
    crew: 'Team Alpha',
    ambulance: 'MARS-03',
    elapsed: '05:12',
    caller: 'Police ZRP',
    distance: '1.8 km',
  },
  {
    id: 'INC-2026-003',
    priority: 'routine',
    type: 'Patient Transfer',
    location: 'Parirenyatwa Hospital',
    status: 'en_route',
    crew: 'Team Bravo',
    ambulance: 'MARS-01',
    elapsed: '12:33',
    caller: 'Dr. Ncube',
  },
];

const mockAmbulances: AmbulanceStatus[] = [
  {
    id: 'AMB-001',
    callSign: 'MARS-01',
    status: 'transporting',
    location: 'En route to Avenues Clinic',
    crew: ['Dr. Tendai C.', 'EMT Lisa M.'],
    currentIncident: 'INC-2026-003',
    eta: '8 min',
  },
  {
    id: 'AMB-002',
    callSign: 'MARS-02',
    status: 'available',
    location: 'Base Station - Harare',
    crew: ['Paramedic John N.', 'EMT Sarah K.'],
  },
  {
    id: 'AMB-003',
    callSign: 'MARS-03',
    status: 'dispatched',
    location: 'Samora Machel Ave',
    crew: ['Lead James S.', 'Paramedic Grace T.'],
    currentIncident: 'INC-2026-002',
    eta: '3 min',
  },
  {
    id: 'AMB-004',
    callSign: 'MARS-04',
    status: 'available',
    location: 'Base Station - Chitungwiza',
    crew: ['Paramedic Michael D.', 'EMT Peter B.'],
  },
];

interface DispatcherDashboardProps {
  onNavigate: (module: Module) => void;
}

export function DispatcherDashboard({ onNavigate }: DispatcherDashboardProps) {
  const [incidents, setIncidents] = useState<ActiveIncident[]>(mockIncidents);
  const [ambulances, setAmbulances] = useState<AmbulanceStatus[]>(mockAmbulances);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showNewIncident, setShowNewIncident] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<ActiveIncident | null>(null);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-600 text-white border-red-700';
      case 'urgent':
        return 'bg-orange-500 text-white border-orange-600';
      case 'routine':
        return 'bg-blue-500 text-white border-blue-600';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'dispatched':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'en_route':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'on_scene':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'transporting':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'available':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'offline':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const availableUnits = ambulances.filter(a => a.status === 'available').length;
  const criticalIncidents = incidents.filter(i => i.priority === 'critical').length;
  const activeIncidents = incidents.filter(i => i.status !== 'completed').length;

  return (
    <div className="h-full flex flex-col bg-gray-900 text-white">
      {/* Top Status Bar - Mission Critical */}
      <div className="bg-black border-b border-gray-700 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-green-400">SYSTEM OPERATIONAL</span>
            </div>
            <div className="text-sm text-gray-400">
              {currentTime.toLocaleTimeString('en-GB', { hour12: false })} • {currentTime.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1 bg-red-900/50 border border-red-700 rounded">
              <AlertCircle className="h-4 w-4 text-red-400" />
              <span className="text-sm font-medium">{criticalIncidents} CRITICAL</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-green-900/50 border border-green-700 rounded">
              <CheckCircle2 className="h-4 w-4 text-green-400" />
              <span className="text-sm font-medium">{availableUnits} UNITS READY</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Left Panel - Active Incidents */}
        <div className="w-1/2 border-r border-gray-700 flex flex-col">
          <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Radio className="h-5 w-5 text-red-500" />
                <h2 className="text-lg font-bold">ACTIVE INCIDENTS</h2>
                <Badge className="bg-red-600 text-white">{activeIncidents}</Badge>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white" onClick={() => setShowNewIncident(true)}>
                  <Phone className="h-4 w-4 mr-2" />
                  NEW CALL
                </Button>
                <Button size="sm" variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700" onClick={() => onNavigate('map-view')}>
                  <MapIcon className="h-4 w-4 mr-2" />
                  MAP VIEW
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {incidents.map((incident) => (
              <Card 
                key={incident.id} 
                className={`bg-gray-800 border-2 ${
                  incident.priority === 'critical' 
                    ? 'border-red-600 shadow-lg shadow-red-900/50' 
                    : incident.priority === 'urgent'
                    ? 'border-orange-600'
                    : 'border-gray-600'
                } hover:shadow-xl transition-all cursor-pointer`}
                onClick={() => setSelectedIncident(incident)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge className={`${getPriorityColor(incident.priority)} text-xs font-bold px-2 py-1`}>
                        {incident.priority.toUpperCase()}
                      </Badge>
                      <Badge className={`${getStatusColor(incident.status)} text-xs font-semibold border`}>
                        {incident.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-white">
                      <Clock className="h-4 w-4" />
                      <span className="font-mono text-sm font-bold">{incident.elapsed}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <h3 className="font-bold text-white text-base mb-1">{incident.type}</h3>
                      <div className="flex items-center gap-2 text-gray-300 text-sm">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{incident.location}</span>
                        {incident.distance && (
                          <Badge variant="outline" className="text-xs border-gray-600 text-gray-400">
                            {incident.distance}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {incident.ambulance && (
                      <div className="flex items-center gap-2 text-sm">
                        <Ambulance className="h-3.5 w-3.5 text-blue-400" />
                        <span className="text-blue-400 font-medium">{incident.ambulance}</span>
                        <span className="text-gray-400">• {incident.crew}</span>
                      </div>
                    )}

                    {incident.status === 'new' && (
                      <div className="mt-3 pt-3 border-t border-gray-700 flex gap-2">
                        <Button 
                          size="sm" 
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold"
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent card click
                            // Handle dispatch logic here
                          }}
                        >
                          <Zap className="h-3.5 w-3.5 mr-1" />
                          DISPATCH NOW
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-gray-600 text-gray-300 hover:bg-gray-700" 
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent double trigger
                            setSelectedIncident(incident);
                          }}
                        >
                          DETAILS
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}

            {incidents.length === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <CheckCircle2 className="h-16 w-16 mb-4" />
                <p className="text-lg font-medium">No Active Incidents</p>
                <p className="text-sm">All clear - System ready</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Resource Status */}
        <div className="w-1/2 flex flex-col bg-gray-850">
          <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
            <div className="flex items-center gap-3">
              <Ambulance className="h-5 w-5 text-blue-500" />
              <h2 className="text-lg font-bold">RESOURCE STATUS</h2>
              <Badge className="bg-blue-600 text-white">{ambulances.length} UNITS</Badge>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-gray-800/50">
            <Card className="bg-green-900/30 border-green-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-green-400 font-medium">AVAILABLE</p>
                    <p className="text-2xl font-bold text-white mt-1">{availableUnits}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-yellow-900/30 border-yellow-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-yellow-400 font-medium">DISPATCHED</p>
                    <p className="text-2xl font-bold text-white mt-1">
                      {ambulances.filter(a => a.status === 'dispatched').length}
                    </p>
                  </div>
                  <Activity className="h-8 w-8 text-yellow-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-blue-900/30 border-blue-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-blue-400 font-medium">IN TRANSIT</p>
                    <p className="text-2xl font-bold text-white mt-1">
                      {ambulances.filter(a => a.status === 'transporting').length}
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Ambulance List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {ambulances.map((ambulance) => (
              <Card 
                key={ambulance.id}
                className={`bg-gray-800 border ${
                  ambulance.status === 'available'
                    ? 'border-green-600'
                    : ambulance.status === 'offline'
                    ? 'border-gray-600'
                    : 'border-yellow-600'
                } hover:shadow-lg transition-all`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Ambulance className={`h-5 w-5 ${
                        ambulance.status === 'available' ? 'text-green-400' : 
                        ambulance.status === 'offline' ? 'text-gray-400' : 
                        'text-yellow-400'
                      }`} />
                      <span className="font-bold text-white text-lg">{ambulance.callSign}</span>
                    </div>
                    <Badge className={`${getStatusColor(ambulance.status)} font-semibold border`}>
                      {ambulance.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-300">
                      <Navigation className="h-3.5 w-3.5" />
                      <span>{ambulance.location}</span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-300">
                      <Users className="h-3.5 w-3.5" />
                      <span>{ambulance.crew.join(', ')}</span>
                    </div>

                    {ambulance.currentIncident && (
                      <div className="mt-2 p-2 bg-yellow-900/30 border border-yellow-700 rounded">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-yellow-400 font-medium">
                            {ambulance.currentIncident}
                          </span>
                          {ambulance.eta && (
                            <span className="text-xs text-white font-bold">ETA: {ambulance.eta}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {ambulance.status === 'available' && (
                    <Button 
                      size="sm" 
                      className="w-full mt-3 bg-green-600 hover:bg-green-700 text-white font-semibold"
                    >
                      ASSIGN TO INCIDENT
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts Hint */}
      <div className="bg-black border-t border-gray-700 px-6 py-2">
        <div className="flex items-center gap-6 text-xs text-gray-500">
          <span><kbd className="px-2 py-1 bg-gray-800 rounded">Ctrl+N</kbd> New Incident</span>
          <span><kbd className="px-2 py-1 bg-gray-800 rounded">Ctrl+M</kbd> Map View</span>
          <span><kbd className="px-2 py-1 bg-gray-800 rounded">Ctrl+D</kbd> Dispatch</span>
          <span><kbd className="px-2 py-1 bg-gray-800 rounded">F1</kbd> Help</span>
        </div>
      </div>

      {/* New Incident Form */}
      <NewIncidentForm
        open={showNewIncident}
        onClose={() => setShowNewIncident(false)}
        onSubmit={(newIncident) => {
          // Convert the new incident to match the ActiveIncident interface
          const activeIncident: ActiveIncident = {
            id: newIncident.id,
            priority: newIncident.priority,
            type: newIncident.type,
            location: newIncident.location.address,
            status: 'new',
            elapsed: '00:00',
            caller: newIncident.caller.name,
          };
          setIncidents([activeIncident, ...incidents]);
          setShowNewIncident(false);
        }}
      />

      {/* Incident Details Dialog */}
      <IncidentDetailsDialog
        open={selectedIncident !== null}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />
    </div>
  );
}