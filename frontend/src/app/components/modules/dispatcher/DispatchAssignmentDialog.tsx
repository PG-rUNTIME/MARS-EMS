import { useState, useEffect } from 'react';
import {
  Ambulance,
  Users,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import { Checkbox } from '@/app/components/ui/checkbox';
import { getAvailableAmbulances, getRecommendedAmbulances, type AmbulanceRecommendation } from '@/app/services/ambulances';
import { getAvailableCrew } from '@/app/services/crews';
import type { Ambulance as AmbulanceType } from '@/app/utils/mockData';
import type { CrewMember } from '@/app/services/crews';

interface DispatchAssignmentDialogProps {
  incidentId: string;
  incidentType: string;
  incidentLocation: string;
  incidentLat?: number;
  incidentLng?: number;
  currentAmbulance?: string;
  currentCrew?: string;
  open: boolean;
  onClose: () => void;
  // ambulanceId = DB id (e.g. AMB001), crewIds = DB user ids (e.g. ["U002","U003"])
  onAssign: (ambulanceId: string, crewIds: string[]) => void;
}

const STATUS_COLORS: Record<string, string> = {
  available:    'bg-green-100 text-green-800',
  dispatched:   'bg-yellow-100 text-yellow-800',
  on_scene:     'bg-purple-100 text-purple-800',
  transporting: 'bg-blue-100 text-blue-800',
  offline:      'bg-gray-100 text-gray-600',
};

export function DispatchAssignmentDialog({
  incidentId,
  incidentType,
  incidentLocation,
  incidentLat,
  incidentLng,
  currentAmbulance,
  currentCrew,
  open,
  onClose,
  onAssign,
}: DispatchAssignmentDialogProps) {
  const [ambulances, setAmbulances] = useState<AmbulanceType[]>([]);
  const [crew, setCrew] = useState<CrewMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAmbulance, setSelectedAmbulance] = useState<string | null>(null);
  const [selectedCrew, setSelectedCrew] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<Record<string, AmbulanceRecommendation>>({});

  // Load real data whenever the dialog opens
  useEffect(() => {
    if (!open) return;
    setSelectedAmbulance(null);
    setSelectedCrew([]);
    setLoading(true);

    const recsPromise = incidentLat != null && incidentLng != null
      ? getRecommendedAmbulances(incidentLat, incidentLng).catch(() => [])
      : Promise.resolve([]);

    Promise.all([getAvailableAmbulances(), getAvailableCrew(), recsPromise])
      .then(([ambs, crewMembers, recs]) => {
        setAmbulances(ambs);
        setCrew(crewMembers);
        const recMap: Record<string, AmbulanceRecommendation> = {};
        recs.forEach((r) => { recMap[r.id] = r; });
        setRecommendations(recMap);
      })
      .catch(() => { /* leave empty — user will see "no units" */ })
      .finally(() => setLoading(false));
  }, [open]);

  const toggleCrew = (id: string) => {
    setSelectedCrew(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const handleAssign = () => {
    if (!selectedAmbulance) return;
    onAssign(selectedAmbulance, selectedCrew);
    onClose();
  };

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
          {/* Current Assignment */}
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

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-3 text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading available units...</span>
            </div>
          ) : (
            <>
              {/* Ambulance selection */}
              <div>
                <Label className="text-base font-semibold mb-3 block">
                  Select Ambulance ({ambulances.length} available)
                </Label>

                {ambulances.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No ambulances currently available.</p>
                ) : (
                  <div className="space-y-3">
                    {ambulances.map((amb) => {
                      const isSelected = selectedAmbulance === amb.id;
                      const rec = recommendations[amb.id];
                      return (
                        <div
                          key={amb.id}
                          onClick={() => setSelectedAmbulance(amb.id)}
                          className={`border-2 rounded-lg p-4 transition-all cursor-pointer
                            ${isSelected
                              ? 'border-red-600 bg-red-50'
                              : rec?.recommended
                              ? 'border-green-400 bg-green-50 hover:border-green-500'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                            }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                                ${isSelected ? 'border-red-600 bg-red-600' : 'border-gray-300'}`}>
                                {isSelected && <CheckCircle2 className="h-3 w-3 text-white" />}
                              </div>
                              <div>
                                <h4 className="font-bold text-lg">{amb.callSign}</h4>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                  <Badge className={`${STATUS_COLORS[amb.status] ?? STATUS_COLORS.offline} text-xs`}>
                                    {amb.status.replace(/_/g, ' ').toUpperCase()}
                                  </Badge>
                                  {rec?.recommended && (
                                    <Badge className="bg-green-600 text-white text-xs">Recommended</Badge>
                                  )}
                                  {rec?.distanceKm != null && (
                                    <span className="text-xs text-gray-500">~{rec.distanceKm} km</span>
                                  )}
                                  {rec && !rec.hasGps && (
                                    <span className="text-xs text-gray-400">No GPS fix</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="ml-8 text-sm text-gray-600 flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{amb.base}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Crew selection */}
              <div>
                <Label className="text-base font-semibold mb-3 block">
                  Assign Crew ({crew.length} on duty)
                </Label>

                {crew.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No crew members currently on duty.</p>
                ) : (
                  <div className="space-y-2">
                    {crew.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 border rounded-lg p-3 bg-white hover:bg-gray-50 cursor-pointer"
                        onClick={() => toggleCrew(member.id)}
                      >
                        <Checkbox
                          checked={selectedCrew.includes(member.id)}
                          onCheckedChange={() => toggleCrew(member.id)}
                        />
                        <Users className="h-4 w-4 text-gray-400" />
                        <div className="flex-1">
                          <span className="font-medium text-sm">{member.name}</span>
                          <span className="text-xs text-gray-500 ml-2">{member.role} • {member.qualification}</span>
                        </div>
                        {member.assignedAmbulance && (
                          <span className="text-xs text-blue-600 font-medium">{member.assignedAmbulance}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Actions */}
          <div className="border-t pt-4 flex gap-3">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold"
              onClick={handleAssign}
              disabled={!selectedAmbulance || loading}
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
