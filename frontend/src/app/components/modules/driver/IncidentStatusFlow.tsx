import { ArrowRight, Check, X, Navigation, Ambulance, Activity, Building, CheckCircle } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Textarea } from '@/app/components/ui/textarea';
import type { IncidentStatus } from '@/app/utils/mockData';
import { useState } from 'react';

interface IncidentStatusFlowProps {
  currentStatus: IncidentStatus;
  onStatusUpdate: (newStatus: IncidentStatus, reason?: string) => void;
  onClose: () => void;
}

export function IncidentStatusFlow({ currentStatus, onStatusUpdate, onClose }: IncidentStatusFlowProps) {
  const [confirmingStatus, setConfirmingStatus] = useState<{ status: IncidentStatus; label: string } | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [showCancellation, setShowCancellation] = useState(false);

  if (showCancellation) {
    const validReason = cancellationReason.trim().length > 0;
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-5" role="dialog" aria-modal="true" aria-labelledby="cancel-incident-title">
          <div>
            <h2 id="cancel-incident-title" className="text-xl font-bold">Cancel incident</h2>
            <p className="text-sm text-gray-600 mt-1">A reason is required for claims audit and reconciliation.</p>
          </div>
          <Textarea
            value={cancellationReason}
            onChange={(event) => setCancellationReason(event.target.value)}
            placeholder="Enter cancellation or stand-down reason"
            aria-label="Cancellation reason"
          />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setShowCancellation(false)}>Back</Button>
            <Button
              disabled={!validReason}
              className="bg-red-600 hover:bg-red-700"
              onClick={() => onStatusUpdate('cancelled', cancellationReason.trim())}
            >
              Confirm cancellation
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const statusFlow: { 
    status: IncidentStatus; 
    label: string; 
    icon: React.ReactNode;
    color: string;
  }[] = [
    { 
      status: 'dispatched', 
      label: 'Dispatched', 
      icon: <Activity className="h-8 w-8" />,
      color: 'bg-blue-600'
    },
    { 
      status: 'en_route', 
      label: 'En Route', 
      icon: <Navigation className="h-8 w-8" />,
      color: 'bg-purple-600'
    },
    { 
      status: 'on_scene', 
      label: 'On Scene', 
      icon: <Ambulance className="h-8 w-8" />,
      color: 'bg-orange-500'
    },
    { 
      status: 'transporting', 
      label: 'Transporting', 
      icon: <ArrowRight className="h-8 w-8" />,
      color: 'bg-indigo-600'
    },
    { 
      status: 'at_hospital', 
      label: 'At Hospital', 
      icon: <Building className="h-8 w-8" />,
      color: 'bg-teal-600'
    },
    { 
      status: 'completed', 
      label: 'Completed', 
      icon: <CheckCircle className="h-8 w-8" />,
      color: 'bg-green-600'
    }
  ];

  const currentIndex = statusFlow.findIndex(s => s.status === currentStatus);
  const nextStatuses = statusFlow.slice(currentIndex + 1);

  // If showing confirmation dialog
  if (confirmingStatus) {
    const statusInfo = statusFlow.find(s => s.status === confirmingStatus.status);
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-6">
          <div className="text-center space-y-3">
            <div className={`${statusInfo?.color} h-20 w-20 rounded-full mx-auto flex items-center justify-center text-white`}>
              {statusInfo?.icon}
            </div>
            <h2 className="text-xl font-bold">Confirm Status Update</h2>
            <p className="text-gray-600">
              Update incident status to <strong>"{confirmingStatus.label}"</strong>?
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => setConfirmingStatus(null)}
              className="h-14 text-base"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                onStatusUpdate(confirmingStatus.status);
                setConfirmingStatus(null);
              }}
              className={`h-14 text-base ${statusInfo?.color} hover:opacity-90`}
            >
              Confirm
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">Update Incident Status</h1>
          <button onClick={onClose} className="p-2">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Current Status */}
        <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-4">
          <p className="text-sm text-gray-600 mb-2">Current Status</p>
          <div className="flex items-center gap-3">
            <div className={`${statusFlow[currentIndex].color} h-12 w-12 rounded-full flex items-center justify-center text-white`}>
              {statusFlow[currentIndex].icon}
            </div>
            <div>
              <p className="font-bold text-lg">{statusFlow[currentIndex].label}</p>
              <p className="text-sm text-gray-600">
                Updated: {new Date().toLocaleTimeString()}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative py-4">
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200" />
          <div 
            className="absolute top-1/2 left-0 h-1 bg-green-600 transition-all duration-500"
            style={{ width: `${((currentIndex + 1) / statusFlow.length) * 100}%` }}
          />
          <div className="relative flex justify-between">
            {statusFlow.map((step, index) => (
              <div 
                key={step.status}
                className={`h-3 w-3 rounded-full ${
                  index <= currentIndex ? 'bg-green-600' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Next Status Options */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700 mb-3">Select Next Status:</p>
          
          {nextStatuses.length > 0 ? (
            <>
              {nextStatuses.map((status) => (
                <button
                  key={status.status}
                  onClick={() => setConfirmingStatus({ status: status.status, label: status.label })}
                  className={`w-full ${status.color} text-white rounded-lg p-6 active:scale-95 transition-transform shadow-lg`}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
                      {status.icon}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-xl font-bold">{status.label}</p>
                      <p className="text-sm opacity-90 mt-1">
                        {getStatusDescription(status.status)}
                      </p>
                    </div>
                    <ArrowRight className="h-6 w-6 flex-shrink-0" />
                  </div>
                </button>
              ))}

              {/* Special Cancel Option */}
              <button
                onClick={() => setShowCancellation(true)}
                className="w-full bg-red-600 text-white rounded-lg p-4 active:scale-95 transition-transform border-2 border-red-700"
              >
                <div className="flex items-center justify-center gap-2">
                  <X className="h-5 w-5" />
                  <span className="font-semibold">Cancel Incident</span>
                </div>
              </button>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Check className="h-8 w-8 text-green-600" />
              </div>
              <p className="font-semibold text-lg">Incident Complete</p>
              <p className="text-sm text-gray-600 mt-1">
                No further status updates available
              </p>
            </div>
          )}
        </div>

        {/* Safety Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
          <div className="flex gap-3">
            <Activity className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm text-yellow-900">Safety First</p>
              <p className="text-sm text-yellow-800 mt-1">
                Only update status when it is safe to do so. Pull over if you are driving.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getStatusDescription(status: IncidentStatus): string {
  switch (status) {
    case 'dispatched':
      return 'Incident assigned, preparing to respond';
    case 'en_route':
      return 'Traveling to incident location';
    case 'on_scene':
      return 'Arrived at scene, assessing situation';
    case 'transporting':
      return 'Patient loaded, en route to hospital';
    case 'at_hospital':
      return 'Arrived at receiving facility';
    case 'completed':
      return 'Handover complete, incident closed';
    case 'cancelled':
      return 'Incident cancelled or stood down';
    default:
      return '';
  }
}
