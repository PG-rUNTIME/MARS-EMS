import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Activity,
  Map as MapIcon,
  LocateFixed,
} from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { NewIncidentForm } from '@/app/components/modules/dispatcher/NewIncidentForm';
import { NewTransferForm } from '@/app/components/modules/dispatcher/NewTransferForm';
import { ArrowRightLeft } from 'lucide-react';
import { IncidentDetailsDialog } from '@/app/components/modules/dispatcher/IncidentDetailsDialog';
import type { Module } from '@/app/components/layout/Sidebar';
import { DispatchAssignmentDialog } from '@/app/components/modules/dispatcher/DispatchAssignmentDialog';
import { useAppState } from '@/app/contexts/AppStateContext';
import { useRole } from '@/app/contexts/RoleContext';
import { createIncident, reassignAmbulance } from '@/app/services/incidents';
import { getAmbulances } from '@/app/services/ambulances';
import type { Ambulance as AmbulanceType, Incident } from '@/app/utils/mockData';

interface DispatcherDashboardProps {
  onNavigate?: (module: Module) => void;
}

export function DispatcherDashboard({ onNavigate }: DispatcherDashboardProps) {
  const { incidents, dispatchIncident, addIncident } = useAppState();
  const { currentUser } = useRole();
  const navigate = useNavigate();
  const [ambulances, setAmbulances] = useState<AmbulanceType[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showNewIncident, setShowNewIncident] = useState(false);
  const [showNewTransfer, setShowNewTransfer] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [dispatchingIncidentId, setDispatchingIncidentId] = useState<string | null>(null);

  // Clock — update every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcuts: Ctrl+N = New Call, Ctrl+D = Dispatch first incoming, Ctrl+M = Map View
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setShowNewIncident(true);
      } else if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const firstIncoming = incidents.find((i: Incident) => i.status === 'incoming');
        if (firstIncoming) setDispatchingIncidentId(firstIncoming.id);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        if (onNavigate) onNavigate('map-view');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [incidents, onNavigate]);

  // Load ambulances from real API, refresh every 15 s
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await getAmbulances();
        if (!cancelled) setAmbulances(data);
      } catch { /* keep previous */ }
    }
    load();
    const interval = setInterval(load, 15_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white border-red-700';
      case 'urgent':   return 'bg-orange-500 text-white border-orange-600';
      case 'high':     return 'bg-orange-400 text-white border-orange-500';
      case 'medium':   return 'bg-yellow-500 text-white border-yellow-600';
      default:         return 'bg-blue-500 text-white border-blue-600';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'incoming':    return 'bg-red-100 text-red-800 border-red-300';
      case 'dispatched':  return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'en_route':    return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'on_scene':    return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'transporting':return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'at_hospital': return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'completed':   return 'bg-green-100 text-green-800 border-green-300';
      case 'available':   return 'bg-green-100 text-green-800 border-green-300';
      default:            return 'bg-gray-100 text-gray-800';
    }
  };

  // Derive elapsed time from callTime string
  const getElapsed = (callTime: string) => {
    try {
      const diff = Date.now() - new Date(callTime).getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    } catch {
      return '—';
    }
  };

  const availableUnits = ambulances.filter(a => a.status === 'available').length;
  const criticalIncidents = incidents.filter((i: Incident) => i.priority === 'critical').length;
  const activeIncidents = incidents.filter((i: Incident) => i.status !== 'completed' && i.status !== 'cancelled').length;

  const dispatchingIncident = incidents.find(i => i.id === dispatchingIncidentId) ?? null;

  return (
    <div className="h-full flex flex-col bg-gray-900 text-white">
      {/* Top Status Bar */}
      <div className="bg-black border-b border-gray-700 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-green-400">SYSTEM OPERATIONAL</span>
            </div>
            <div className="text-sm text-gray-400">
              {currentTime.toLocaleTimeString('en-GB', { hour12: false })} •{' '}
              {currentTime.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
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
        {/* Left Panel — Active Incidents */}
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
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setShowNewTransfer(true)}>
                  <ArrowRightLeft className="h-4 w-4 mr-2" />
                  TRANSFER
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-gray-600 text-gray-300 hover:bg-gray-700"
                  onClick={() => onNavigate ? onNavigate('map-view') : undefined}
                >
                  <MapIcon className="h-4 w-4 mr-2" />
                  MAP VIEW
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {incidents
              .filter((i: Incident) => i.status !== 'completed' && i.status !== 'cancelled')
              .map((incident: Incident) => (
              <Card
                key={incident.id}
                className={`bg-gray-800 border-2 ${
                  incident.priority === 'critical'
                    ? 'border-red-600 shadow-lg shadow-red-900/50'
                    : incident.priority === 'urgent' || incident.priority === 'high'
                    ? 'border-orange-600'
                    : 'border-gray-600'
                } hover:shadow-xl transition-all cursor-pointer`}
                onClick={() => setSelectedIncident(incident)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`${getPriorityColor(incident.priority)} text-xs font-bold px-2 py-1`}>
                        {incident.priority.toUpperCase()}
                      </Badge>
                      <Badge className={`${getStatusColor(incident.status)} text-xs font-semibold border`}>
                        {incident.status.replace(/_/g, ' ').toUpperCase()}
                      </Badge>
                      {(incident as any).incidentCategory === 'transfer' && (
                        <Badge className="bg-blue-700 text-blue-100 text-xs border border-blue-500">
                          TRANSFER
                        </Badge>
                      )}
                      {(incident as any).policeRequired && (
                        <Badge className="bg-slate-700 text-slate-200 text-xs border border-slate-500">POLICE</Badge>
                      )}
                      {(incident as any).fireRequired && (
                        <Badge className="bg-orange-800 text-orange-200 text-xs border border-orange-600">FIRE</Badge>
                      )}
                    </div>
                    <div className="flex flex-col items-end text-white">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span className="font-mono text-sm font-bold">{getElapsed(incident.callTime)}</span>
                      </div>
                      <span className="text-xs text-gray-500">elapsed</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <h3 className="font-bold text-white text-base mb-1">{incident.type}</h3>
                      <div className="flex items-center gap-2 text-gray-300 text-sm">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{incident.location.address}</span>
                      </div>
                    </div>

                    {incident.assignedAmbulance && (
                      <div className="flex items-center gap-2 text-sm">
                        <Ambulance className="h-3.5 w-3.5 text-blue-400" />
                        <span className="text-blue-400 font-medium">{incident.assignedAmbulance}</span>
                        {incident.crew.length > 0 && (
                          <span className="text-gray-400">• {incident.crew.join(', ')}</span>
                        )}
                      </div>
                    )}

                    {incident.status === 'incoming' && (
                      <div className="mt-3 pt-3 border-t border-gray-700 flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDispatchingIncidentId(incident.id);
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
                            e.stopPropagation();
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

            {activeIncidents === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <CheckCircle2 className="h-16 w-16 mb-4" />
                <p className="text-lg font-medium">No Active Incidents</p>
                <p className="text-sm">All clear — System ready</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel — Resource Status */}
        <div className="w-1/2 flex flex-col">
          <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
            <div className="flex items-center gap-3">
              <Ambulance className="h-5 w-5 text-blue-500" />
              <h2 className="text-lg font-bold">RESOURCE STATUS</h2>
              <Badge className="bg-blue-600 text-white">{ambulances.length} UNITS</Badge>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-4 gap-3 p-4 bg-gray-800/50">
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
            <Card className="bg-purple-900/30 border-purple-700">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-purple-400 font-medium">ON SCENE</p>
                    <p className="text-2xl font-bold text-white mt-1">
                      {ambulances.filter(a => a.status === 'on_scene').length}
                    </p>
                  </div>
                  <MapPin className="h-8 w-8 text-purple-400" />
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
                  ambulance.status === 'available' ? 'border-green-600' : 'border-yellow-600'
                } hover:shadow-lg transition-all`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Ambulance className={`h-5 w-5 ${
                        ambulance.status === 'available' ? 'text-green-400' : 'text-yellow-400'
                      }`} />
                      <span className="font-bold text-white text-lg">{ambulance.callSign}</span>
                    </div>
                    <Badge className={`${getStatusColor(ambulance.status)} font-semibold border`}>
                      {ambulance.status.replace(/_/g, ' ').toUpperCase()}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-300">
                      <Navigation className="h-3.5 w-3.5" />
                      <span>{ambulance.base}</span>
                    </div>
                    {ambulance.crew.length > 0 && (
                      <div className="flex items-center gap-2 text-gray-300">
                        <Users className="h-3.5 w-3.5" />
                        <span>{ambulance.crew.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-gray-700">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full border-gray-600 text-gray-300 hover:bg-blue-900/40 hover:border-blue-500 hover:text-blue-300 transition-colors"
                      onClick={() => navigate(`/map-view?focus=${ambulance.callSign}`)}
                    >
                      <LocateFixed className="h-3.5 w-3.5 mr-2" />
                      Locate on Map
                    </Button>
                  </div>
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
        </div>
      </div>

      {/* Dispatch Assignment Dialog */}
      <DispatchAssignmentDialog
        incidentId={dispatchingIncidentId || ''}
        incidentType={dispatchingIncident?.type || ''}
        incidentLocation={dispatchingIncident?.location.address || ''}
        open={dispatchingIncidentId !== null}
        onClose={() => setDispatchingIncidentId(null)}
        onAssign={(ambulanceId, crew) => {
          if (dispatchingIncidentId) {
            dispatchIncident(dispatchingIncidentId, ambulanceId, crew, currentUser?.name || 'Dispatcher');
            setDispatchingIncidentId(null);
          }
        }}
      />

      {/* New Incident Form — calls real API */}
      <NewIncidentForm
        open={showNewIncident}
        onClose={() => setShowNewIncident(false)}
        onSubmit={async (formData: Record<string, any>) => {
          try {
            const created = await createIncident({
              type: formData.type,
              priority: formData.priority,
              location: { address: formData.location?.address || formData.address || '' },
              patientInfo: formData.patientInfo ?? formData.patient ?? {},
              description: formData.emergencyCallSummary || formData.description || '',
              notes: formData.notes || '',
              caller: formData.caller,
              callerAnonymous: formData.callerAnonymous,
              callerPhoneUnavailableReason: formData.callerPhoneUnavailableReason,
              paymentMethod: formData.paymentMethod,
              medicalAidProviderId: formData.medicalAidProviderId,
              medicalAidMembership: formData.medicalAidMembership,
              policeRequired: formData.policeRequired,
              fireRequired: formData.fireRequired,
            } as any);
            addIncident(created);
            setShowNewIncident(false);
            setDispatchingIncidentId(created.id);
          } catch {
            setShowNewIncident(false);
          }
        }}
      />

      {/* New Transfer Form */}
      <NewTransferForm
        open={showNewTransfer}
        onClose={() => setShowNewTransfer(false)}
        onSubmit={async (transferData: Record<string, any>) => {
          try {
            const created = await createIncident({
              type: transferData.type || 'Patient Transfer',
              priority: transferData.priority,
              location: { address: transferData.location?.address || '' },
              patientInfo: transferData.patientInfo ?? {},
              description: transferData.description || '',
              notes: transferData.notes || '',
              caller: transferData.caller,
              callerAnonymous: transferData.callerAnonymous,
              callerPhoneUnavailableReason: transferData.callerPhoneUnavailableReason,
              paymentMethod: transferData.paymentMethod,
              medicalAidProviderId: transferData.medicalAidProviderId,
              medicalAidMembership: transferData.medicalAidMembership,
              // Transfer-specific (passed as extra fields; backend /transfer route handles these)
              incidentCategory: 'transfer',
              transferFromHospitalId: transferData.transferFromHospitalId,
              transferToHospitalId: transferData.transferToHospitalId,
              transferType: transferData.transferType,
              bookingDatetime: transferData.bookingDatetime,
              bookingConfirmed: transferData.bookingConfirmed,
              bookingConfirmedBy: transferData.bookingConfirmedBy,
            } as any);
            addIncident(created);
            setShowNewTransfer(false);
          } catch {
            setShowNewTransfer(false);
          }
        }}
      />

      {/* Incident Details Dialog
          IncidentDetailsDialog expects location:string and caller:string,
          but AppStateContext Incident has location:{address,...} and caller:{name,phone,...}.
          Normalise here so React never tries to render an object as JSX.  */}
      <IncidentDetailsDialog
        open={selectedIncident !== null}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident ? {
          ...selectedIncident,
          location: typeof selectedIncident.location === 'string'
            ? selectedIncident.location
            : (selectedIncident.location as any)?.address ?? '',
          caller: typeof selectedIncident.caller === 'string'
            ? selectedIncident.caller
            : [
                (selectedIncident.caller as any)?.name,
                (selectedIncident.caller as any)?.phone,
              ].filter(Boolean).join(' • '),
          elapsed: getElapsed(selectedIncident.callTime),
          ambulance: selectedIncident.assignedAmbulance ?? undefined,
          crew: Array.isArray(selectedIncident.crew)
            ? selectedIncident.crew.join(', ')
            : selectedIncident.crew ?? undefined,
        } as any : null}
        onDispatch={(incidentId, ambulanceId, crewIds) => {
          dispatchIncident(incidentId, ambulanceId, crewIds, currentUser?.name || 'Dispatcher');
          setSelectedIncident(null);
        }}
        onReassign={async (incidentId, ambulanceId, crewIds) => {
          const updated = await reassignAmbulance(incidentId, ambulanceId, crewIds, currentUser?.name || 'Dispatcher');
          if (updated) {
            setSelectedIncident(null);
          }
        }}
      />
    </div>
  );
}
