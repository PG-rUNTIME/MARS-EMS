import { useState } from 'react';
import { MapPin, Clock, Ambulance, FileText, Package, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useAppState } from '@/app/contexts/AppStateContext';
import { useRole } from '@/app/contexts/RoleContext';
import { DispatchAlert } from './DispatchAlert';
import { PatientCareReport } from './PatientCareReport';
import { InventoryUsage } from './InventoryUsage';

export function AssignedIncidents() {
  const { incidents, activeDispatch, setActiveDispatch, updateIncidentStatus } = useAppState();
  const { currentUser } = useRole();

  const [showPCR, setShowPCR] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  // Driver sees all active incidents that have been dispatched (have an assigned ambulance)
  // Phase 2 will filter by the driver's specific assigned ambulance from the DB
  const myIncidents = incidents.filter(
    (inc) =>
      inc.status !== 'completed' &&
      inc.status !== 'cancelled' &&
      inc.status !== 'incoming' &&
      inc.assignedAmbulance != null
  );

  const handleAcceptDispatch = () => {
    if (activeDispatch) {
      updateIncidentStatus(activeDispatch.id, 'en_route', currentUser?.name || 'Driver');
      setActiveDispatch(null);
    }
  };

  const handleRejectDispatch = () => {
    setActiveDispatch(null);
  };

  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'dispatched': return 'bg-yellow-100 text-yellow-800';
      case 'en_route': return 'bg-blue-100 text-blue-800';
      case 'on_scene': return 'bg-purple-100 text-purple-800';
      case 'transporting': return 'bg-indigo-100 text-indigo-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-4 space-y-4 bg-gray-50 min-h-full">
      {/* Active Dispatch Alert — shown as full-screen overlay */}
      {activeDispatch && (
        <DispatchAlert
          incident={activeDispatch}
          onAccept={handleAcceptDispatch}
          onReject={handleRejectDispatch}
        />
      )}

      {/* PCR Form */}
      {showPCR && selectedIncident && (
        <PatientCareReport
          incident={selectedIncident}
          ambulanceId={selectedIncident.assignedAmbulance || 'MARS-01'}
          driverName={currentUser?.name || 'Driver'}
          onClose={() => setShowPCR(false)}
          onSave={() => {
            setShowPCR(false);
            setSelectedIncidentId(null);
          }}
        />
      )}

      {/* Inventory Usage Form */}
      {showInventory && selectedIncident && (
        <InventoryUsage
          incident={selectedIncident}
          ambulanceId={selectedIncident.assignedAmbulance || 'MARS-01'}
          onClose={() => setShowInventory(false)}
          onSave={() => {
            setShowInventory(false);
            setSelectedIncidentId(null);
          }}
        />
      )}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assigned Incidents</h1>
        <p className="text-gray-600 mt-1">Your active and in-progress incidents</p>
      </div>

      {myIncidents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">No active incidents</p>
            <p className="text-gray-400 text-sm mt-1">You will be notified when a new incident is dispatched to you.</p>
          </CardContent>
        </Card>
      ) : (
        myIncidents.map((incident) => (
          <Card key={incident.id} className="border-l-4 border-l-red-500">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-base">{incident.type}</CardTitle>
                  <p className="text-xs text-gray-500 mt-0.5 font-mono">{incident.id}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge className={getStatusColor(incident.status)}>
                    {incident.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                  <Badge className={incident.priority === 'critical' ? 'bg-red-600 text-white' : 'bg-orange-100 text-orange-800'}>
                    {incident.priority.toUpperCase()}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-2 text-sm text-gray-700">
                <MapPin className="h-4 w-4 mt-0.5 text-red-500 flex-shrink-0" />
                <span>{incident.location.address}</span>
              </div>

              {incident.patientInfo?.name && (
                <div className="text-sm text-gray-700">
                  <span className="font-medium">Patient: </span>
                  {incident.patientInfo.name}
                  {incident.patientInfo.age && ` • ${incident.patientInfo.age} yrs`}
                  {incident.patientInfo.gender && ` • ${incident.patientInfo.gender}`}
                </div>
              )}

              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Clock className="h-4 w-4" />
                <span>Called: {incident.callTime ? new Date(incident.callTime).toLocaleTimeString('en-GB') : '—'}</span>
              </div>

              {/* Action buttons — full status chain */}
              <div className="flex flex-wrap gap-2 pt-2 border-t">
                {/* dispatched → en_route */}
                {incident.status === 'dispatched' && (
                  <Button
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => updateIncidentStatus(incident.id, 'en_route', currentUser?.name || 'Driver')}
                  >
                    <Ambulance className="h-4 w-4 mr-1" />
                    En Route
                  </Button>
                )}

                {/* en_route → on_scene */}
                {incident.status === 'en_route' && (
                  <Button
                    size="sm"
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                    onClick={() => {
                      setSelectedIncidentId(incident.id);
                      updateIncidentStatus(incident.id, 'on_scene', currentUser?.name || 'Driver');
                    }}
                  >
                    <Ambulance className="h-4 w-4 mr-1" />
                    Arrived on Scene
                  </Button>
                )}

                {/* on_scene → transporting */}
                {incident.status === 'on_scene' && (
                  <Button
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                    onClick={() => updateIncidentStatus(incident.id, 'transporting', currentUser?.name || 'Driver')}
                  >
                    Transporting Patient
                  </Button>
                )}

                {/* transporting → at_hospital */}
                {incident.status === 'transporting' && (
                  <Button
                    size="sm"
                    className="bg-teal-600 hover:bg-teal-700 text-white"
                    onClick={() => updateIncidentStatus(incident.id, 'at_hospital', currentUser?.name || 'Driver')}
                  >
                    Arrived at Hospital
                  </Button>
                )}

                {/* at_hospital → completed */}
                {incident.status === 'at_hospital' && (
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => updateIncidentStatus(incident.id, 'completed', currentUser?.name || 'Driver')}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Mark Completed
                  </Button>
                )}

                {/* PCR + Inventory available from on_scene onwards */}
                {(incident.status === 'on_scene' || incident.status === 'transporting' || incident.status === 'at_hospital') && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedIncidentId(incident.id);
                        setShowPCR(true);
                      }}
                    >
                      <FileText className="h-4 w-4 mr-1" />
                      Patient Care Report
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedIncidentId(incident.id);
                        setShowInventory(true);
                      }}
                    >
                      <Package className="h-4 w-4 mr-1" />
                      Log Inventory
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
