import { useState } from 'react';
import { 
  Ambulance, 
  Users, 
  MapPin, 
  Clock,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';

interface AmbulanceOption {
  id: string;
  callSign: string;
  status: 'available' | 'dispatched' | 'on_scene' | 'transporting' | 'offline';
  location: string;
  crew: string[];
  eta?: string;
  distance?: string;
}

interface DispatchAssignmentDialogProps {
  incidentId: string;
  incidentType: string;
  incidentLocation: string;
  currentAmbulance?: string;
  currentCrew?: string;
  open: boolean;
  onClose: () => void;
  onAssign: (ambulanceId: string, crew: string[]) => void;
}

const mockAmbulances: AmbulanceOption[] = [
  {
    id: 'AMB-001',
    callSign: 'MARS-01',
    status: 'available',
    location: 'Harare Central Station',
    crew: ['Dr. Tendai C.', 'EMT Lisa M.'],
    distance: '2.1 km',
    eta: '4 min',
  },
  {
    id: 'AMB-002',
    callSign: 'MARS-02',
    status: 'available',
    location: 'Avondale Station',
    crew: ['Paramedic John D.', 'EMT Sarah K.'],
    distance: '3.5 km',
    eta: '6 min',
  },
  {
    id: 'AMB-003',
    callSign: 'MARS-03',
    status: 'dispatched',
    location: 'Samora Machel Ave',
    crew: ['Lead James S.', 'Paramedic Grace T.'],
  },
  {
    id: 'AMB-004',
    callSign: 'MARS-04',
    status: 'available',
    location: 'Eastlea Station',
    crew: ['Dr. Chipo M.', 'EMT Frank R.'],
    distance: '5.2 km',
    eta: '9 min',
  },
];

export function DispatchAssignmentDialog({
  incidentId,
  incidentType,
  incidentLocation,
  currentAmbulance,
  currentCrew,
  open,
  onClose,
  onAssign,
}: DispatchAssignmentDialogProps) {
  const [selectedAmbulance, setSelectedAmbulance] = useState<string | null>(null);

  const handleAssign = () => {
    if (selectedAmbulance) {
      const ambulance = mockAmbulances.find(amb => amb.id === selectedAmbulance);
      if (ambulance) {
        onAssign(ambulance.callSign, ambulance.crew);
        onClose();
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'dispatched':
        return 'bg-yellow-100 text-yellow-800';
      case 'on_scene':
        return 'bg-purple-100 text-purple-800';
      case 'transporting':
        return 'bg-blue-100 text-blue-800';
      case 'offline':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const availableAmbulances = mockAmbulances.filter(amb => amb.status === 'available');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-xl font-bold flex items-center gap-3">
                <Ambulance className="h-5 w-5 text-red-600" />
                {currentAmbulance ? 'Modify Assignment' : 'Dispatch Unit'}
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-500 mt-1">
                {incidentId} • {incidentType} at {incidentLocation}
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

        <div className="space-y-6 mt-4">
          {/* Current Assignment (if exists) */}
          {currentAmbulance && currentCrew && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <span className="font-semibold text-blue-900">Current Assignment</span>
              </div>
              <div className="text-sm text-blue-800">
                <p><strong>Unit:</strong> {currentAmbulance}</p>
                <p><strong>Crew:</strong> {currentCrew}</p>
              </div>
            </div>
          )}

          {/* Available Ambulances */}
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Select Ambulance ({availableAmbulances.length} available)
            </Label>
            
            <div className="space-y-3">
              {mockAmbulances.map((ambulance) => {
                const isSelected = selectedAmbulance === ambulance.id;
                const isAvailable = ambulance.status === 'available';
                
                return (
                  <div
                    key={ambulance.id}
                    onClick={() => isAvailable && setSelectedAmbulance(ambulance.id)}
                    className={`
                      border-2 rounded-lg p-4 transition-all cursor-pointer
                      ${isSelected 
                        ? 'border-red-600 bg-red-50' 
                        : isAvailable 
                          ? 'border-gray-200 hover:border-gray-300 bg-white' 
                          : 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'
                      }
                    `}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className={`
                          w-5 h-5 rounded-full border-2 flex items-center justify-center
                          ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-300'}
                        `}>
                          {isSelected && <CheckCircle2 className="h-3 w-3 text-white" />}
                        </div>
                        <div>
                          <h4 className="font-bold text-lg">{ambulance.callSign}</h4>
                          <Badge className={`${getStatusColor(ambulance.status)} text-xs mt-1`}>
                            {ambulance.status.toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                      
                      {ambulance.eta && (
                        <div className="text-right">
                          <div className="text-sm font-semibold text-gray-900">ETA: {ambulance.eta}</div>
                          <div className="text-xs text-gray-500">{ambulance.distance}</div>
                        </div>
                      )}
                    </div>

                    <div className="ml-8 space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{ambulance.location}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-600">
                        <Users className="h-3.5 w-3.5" />
                        <span>{ambulance.crew.join(', ')}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="border-t pt-4 flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold"
              onClick={handleAssign}
              disabled={!selectedAmbulance}
            >
              <Ambulance className="h-4 w-4 mr-2" />
              {currentAmbulance ? 'Update Assignment' : 'Dispatch Unit'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
