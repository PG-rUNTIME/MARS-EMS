import { 
  AlertCircle, 
  MapPin, 
  Clock, 
  Phone, 
  User,
  Ambulance,
  Users,
  FileText,
  Navigation,
  Activity,
  Calendar,
  X,
  Map as MapIcon
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useState } from 'react';
import { DispatchAssignmentDialog } from '@/app/components/modules/dispatcher/DispatchAssignmentDialog';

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

interface IncidentDetailsDialogProps {
  incident: ActiveIncident | null;
  open: boolean;
  onClose: () => void;
}

export function IncidentDetailsDialog({ incident, open, onClose }: IncidentDetailsDialogProps) {
  if (!incident) return null;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-600 text-white';
      case 'urgent':
        return 'bg-orange-500 text-white';
      case 'routine':
        return 'bg-blue-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-gray-100 text-gray-800';
      case 'dispatched':
        return 'bg-yellow-100 text-yellow-800';
      case 'en_route':
        return 'bg-blue-100 text-blue-800';
      case 'on_scene':
        return 'bg-purple-100 text-purple-800';
      case 'transporting':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  const [isDispatchAssignmentOpen, setDispatchAssignmentOpen] = useState(false);

  const handleAssignment = (ambulanceId: string, crew: string[]) => {
    console.log('Assigned:', ambulanceId, crew);
    // This would update the incident status in the parent component
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                  <AlertCircle className="h-6 w-6 text-red-600" />
                  Incident Details
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-500 mt-1">
                  Case ID: {incident.id} • {incident.type} at {incident.location}
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="absolute right-4 top-4"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="space-y-6 mt-6">
            {/* Priority and Status */}
            <div className="flex gap-3">
              <Badge className={`${getPriorityColor(incident.priority)} text-sm px-3 py-1`}>
                {incident.priority.toUpperCase()}
              </Badge>
              <Badge className={`${getStatusColor(incident.status)} text-sm px-3 py-1`}>
                {getStatusLabel(incident.status)}
              </Badge>
            </div>

            {/* Main Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Incident Type
                  </h3>
                  <p className="text-lg font-bold text-gray-900">{incident.type}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2 flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Location
                  </h3>
                  <p className="text-gray-900">{incident.location}</p>
                  {incident.distance && (
                    <p className="text-sm text-gray-500 mt-1">
                      <Navigation className="h-3 w-3 inline mr-1" />
                      {incident.distance} from nearest station
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2 flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Caller Information
                  </h3>
                  <p className="text-gray-900">{incident.caller}</p>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2 flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Time Elapsed
                  </h3>
                  <p className="text-lg font-mono font-bold text-red-600">{incident.elapsed}</p>
                </div>

                {incident.ambulance && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2 flex items-center gap-2">
                      <Ambulance className="h-4 w-4" />
                      Assigned Unit
                    </h3>
                    <p className="text-gray-900 font-semibold">{incident.ambulance}</p>
                  </div>
                )}

                {incident.crew && (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2 flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Assigned Crew
                    </h3>
                    <p className="text-gray-900">{incident.crew}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Timeline Section */}
            <div className="border-t pt-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Incident Timeline
              </h3>
              <div className="space-y-3">
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-gray-300"></div>
                    <div className="w-0.5 h-full bg-gray-300 mt-1"></div>
                  </div>
                  <div className="pb-4">
                    <p className="font-semibold text-gray-900">Incident Reported</p>
                    <p className="text-sm text-gray-500">Caller: {incident.caller}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date().toLocaleTimeString()} - {incident.elapsed} ago
                    </p>
                  </div>
                </div>

                {incident.status !== 'new' && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                      {incident.status !== 'dispatched' && <div className="w-0.5 h-full bg-gray-300 mt-1"></div>}
                    </div>
                    <div className="pb-4">
                      <p className="font-semibold text-gray-900">Unit Dispatched</p>
                      <p className="text-sm text-gray-500">{incident.ambulance} - {incident.crew}</p>
                      <p className="text-xs text-gray-400 mt-1">Response initiated</p>
                    </div>
                  </div>
                )}

                {(incident.status === 'en_route' || incident.status === 'on_scene' || incident.status === 'transporting') && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                      {(incident.status === 'on_scene' || incident.status === 'transporting') && <div className="w-0.5 h-full bg-gray-300 mt-1"></div>}
                    </div>
                    <div className="pb-4">
                      <p className="font-semibold text-gray-900">En Route</p>
                      <p className="text-sm text-gray-500">Unit responding to location</p>
                    </div>
                  </div>
                )}

                {(incident.status === 'on_scene' || incident.status === 'transporting') && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                      {incident.status === 'transporting' && <div className="w-0.5 h-full bg-gray-300 mt-1"></div>}
                    </div>
                    <div className="pb-4">
                      <p className="font-semibold text-gray-900">On Scene</p>
                      <p className="text-sm text-gray-500">Crew attending to patient</p>
                    </div>
                  </div>
                )}

                {incident.status === 'transporting' && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    </div>
                    <div className="pb-4">
                      <p className="font-semibold text-gray-900">Transporting</p>
                      <p className="text-sm text-gray-500">En route to medical facility</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Additional Details */}
            <div className="border-t pt-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Additional Information</h3>
              <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Incident ID:</span>
                  <span className="font-mono font-semibold">{incident.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Priority Level:</span>
                  <span className="font-semibold uppercase">{incident.priority}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Status:</span>
                  <span className="font-semibold">{getStatusLabel(incident.status)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Reported By:</span>
                  <span>{incident.caller}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="border-t pt-6 flex gap-3">
              {incident.status === 'new' ? (
                <Button className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold" onClick={() => setDispatchAssignmentOpen(true)}>
                  <Ambulance className="h-4 w-4 mr-2" />
                  Dispatch Unit
                </Button>
              ) : incident.ambulance && (incident.status === 'dispatched' || incident.status === 'en_route') ? (
                <Button variant="outline" className="flex-1 border-blue-600 text-blue-600 hover:bg-blue-50" onClick={() => setDispatchAssignmentOpen(true)}>
                  <Ambulance className="h-4 w-4 mr-2" />
                  Modify Assignment
                </Button>
              ) : null}
              <Button variant="outline" className="flex-1">
                <MapIcon className="h-4 w-4 mr-2" />
                View on Map
              </Button>
              <Button variant="outline" className="flex-1">
                <Phone className="h-4 w-4 mr-2" />
                Contact Caller
              </Button>
            </div>

            {/* Powered by CassavaAI */}
            <div className="text-center pt-2">
              <p className="text-xs text-gray-400">Powered by CassavaAI</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <DispatchAssignmentDialog
        incidentId={incident.id}
        incidentType={incident.type}
        incidentLocation={incident.location}
        currentAmbulance={incident.ambulance}
        currentCrew={incident.crew}
        open={isDispatchAssignmentOpen}
        onClose={() => setDispatchAssignmentOpen(false)}
        onAssign={handleAssignment}
      />
    </>
  );
}