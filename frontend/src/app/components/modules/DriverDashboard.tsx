import { useState, useEffect } from 'react';
import { 
  AlertCircle, 
  Navigation, 
  Activity, 
  Clock, 
  MapPin,
  Phone,
  ChevronRight,
  Truck,
  Package,
  CheckCircle2,
  Bell,
  BellRing,
  Calendar,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { DispatchAlert } from './driver/DispatchAlert';
import { IncidentStatusFlow } from './driver/IncidentStatusFlow';
import { PatientCareReport } from './driver/PatientCareReport';
import { InventoryUsage } from './driver/InventoryUsage';
import { HandoverForm } from './driver/HandoverForm';
import type { Incident, IncidentStatus } from '@/app/utils/mockData';

interface DriverDashboardProps {
  ambulanceId?: string;
  driverName?: string;
}

export function DriverDashboard({ 
  ambulanceId = 'AMB002', 
  driverName = 'David Mutasa' 
}: DriverDashboardProps) {
  // Mock current incident - in production this would come from real-time data
  const [currentIncident, setCurrentIncident] = useState<Incident | null>({
    id: 'INC001',
    callTime: new Date().toISOString(),
    status: 'dispatched',
    priority: 'critical',
    type: 'Cardiac Arrest',
    location: { 
      lat: -17.8356, 
      lng: 31.0419, 
      address: '123 Samora Machel Ave, Harare' 
    },
    patientInfo: {
      name: 'John Moyo',
      age: 58,
      gender: 'Male',
      membership: 'Health 263 - 123456789'
    },
    assignedAmbulance: ambulanceId,
    crew: ['U004', 'U005'],
    notes: 'Patient experiencing chest pain and shortness of breath',
    timeline: [
      { time: new Date().toLocaleTimeString(), event: 'Call received', user: 'Dispatcher 1' },
      { time: new Date().toLocaleTimeString(), event: 'MARS-02 dispatched', user: 'Dispatcher 1' }
    ]
  });

  const [pendingAlert, setPendingAlert] = useState(true);
  const [showStatusFlow, setShowStatusFlow] = useState(false);
  const [showPCR, setShowPCR] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showHandover, setShowHandover] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSync, setLastSync] = useState(new Date());

  // Simulate online/offline detection
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAcceptIncident = () => {
    setPendingAlert(false);
    if (currentIncident) {
      setCurrentIncident({
        ...currentIncident,
        status: 'en_route',
        timeline: [
          ...currentIncident.timeline,
          { time: new Date().toLocaleTimeString(), event: 'Incident accepted', user: driverName }
        ]
      });
    }
  };

  const handleStatusUpdate = (newStatus: IncidentStatus, reason?: string) => {
    if (currentIncident) {
      setCurrentIncident({
        ...currentIncident,
        status: newStatus,
        timeline: [
          ...currentIncident.timeline,
          { 
            time: new Date().toLocaleTimeString(), 
            event: `Status updated to ${newStatus.replace('_', ' ')}${reason ? `: ${reason}` : ''}`,
            user: driverName 
          }
        ]
      });
      setShowStatusFlow(false);
      setLastSync(new Date());
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      default: return 'bg-green-600 text-white';
    }
  };

  const getStatusColor = (status: IncidentStatus) => {
    switch (status) {
      case 'dispatched': return 'bg-blue-600';
      case 'en_route': return 'bg-purple-600';
      case 'on_scene': return 'bg-orange-500';
      case 'transporting': return 'bg-indigo-600';
      case 'at_hospital': return 'bg-teal-600';
      case 'completed': return 'bg-green-600';
      default: return 'bg-gray-600';
    }
  };

  // If there's a pending alert, show it
  if (pendingAlert && currentIncident) {
    return (
      <DispatchAlert 
        incident={currentIncident}
        onAccept={handleAcceptIncident}
        onReject={() => {
          setPendingAlert(false);
          setCurrentIncident(null);
        }}
      />
    );
  }

  // Show status flow overlay
  if (showStatusFlow && currentIncident) {
    return (
      <IncidentStatusFlow
        currentStatus={currentIncident.status}
        onStatusUpdate={handleStatusUpdate}
        onClose={() => setShowStatusFlow(false)}
      />
    );
  }

  // Show PCR form
  if (showPCR && currentIncident) {
    return (
      <PatientCareReport
        incident={currentIncident}
        ambulanceId={ambulanceId}
        driverName={driverName}
        onClose={() => setShowPCR(false)}
        onSave={() => {
          setShowPCR(false);
          setLastSync(new Date());
        }}
      />
    );
  }

  // Show inventory usage
  if (showInventory && currentIncident) {
    return (
      <InventoryUsage
        incident={currentIncident}
        ambulanceId={ambulanceId}
        onClose={() => setShowInventory(false)}
        onSave={() => {
          setShowInventory(false);
          setLastSync(new Date());
        }}
      />
    );
  }

  // Show handover form
  if (showHandover && currentIncident) {
    return (
      <HandoverForm
        incident={currentIncident}
        ambulanceId={ambulanceId}
        driverName={driverName}
        onClose={() => setShowHandover(false)}
        onComplete={() => {
          setShowHandover(false);
          setCurrentIncident(null);
          setLastSync(new Date());
        }}
      />
    );
  }

  // Main driver dashboard
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header with sync status */}
      <div className="bg-red-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              <h1 className="text-lg font-bold">MARS-02</h1>
            </div>
            <p className="text-xs opacity-90">{driverName}</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 justify-end">
              <div className={`h-2 w-2 rounded-full ${isOnline ? 'bg-green-400' : 'bg-yellow-400'}`} />
              <span className="text-xs">{isOnline ? 'Online' : 'Offline'}</span>
            </div>
            <p className="text-xs opacity-75">Sync: {lastSync.toLocaleTimeString()}</p>
          </div>
        </div>
      </div>

      {/* Active Incident Card */}
      {currentIncident ? (
        <div className="p-4 space-y-4">
          {/* Current Status */}
          <Card className="border-2 border-red-600">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Active Incident</CardTitle>
                <Badge className={getPriorityColor(currentIncident.priority)}>
                  {currentIncident.priority.toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <Activity className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-semibold text-lg">{currentIncident.type}</p>
                  <p className="text-sm text-gray-600">{currentIncident.id}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gray-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-medium">{currentIncident.location.address}</p>
                  <button className="text-sm text-blue-600 mt-1 flex items-center gap-1">
                    <Navigation className="h-3 w-3" />
                    Open in Maps
                  </button>
                </div>
              </div>

              {currentIncident.patientInfo?.name && (
                <div className="flex items-start gap-3 pt-2 border-t">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{currentIncident.patientInfo.name}</p>
                    <p className="text-xs text-gray-600">
                      {currentIncident.patientInfo.age} yrs • {currentIncident.patientInfo.gender}
                    </p>
                    {currentIncident.patientInfo.membership && (
                      <p className="text-xs text-gray-500 mt-1">{currentIncident.patientInfo.membership}</p>
                    )}
                  </div>
                  <Button variant="outline" size="sm">
                    <Phone className="h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="pt-2">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-600">
                    Dispatched: {new Date(currentIncident.callTime).toLocaleTimeString()}
                  </span>
                </div>
                <Badge className={`${getStatusColor(currentIncident.status)} text-white w-full justify-center py-2`}>
                  {currentIncident.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions - Large touch targets */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setShowStatusFlow(true)}
              className="bg-white border-2 border-blue-600 rounded-lg p-4 active:bg-blue-50 transition-colors"
            >
              <div className="flex flex-col items-center gap-2">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <Activity className="h-6 w-6 text-blue-600" />
                </div>
                <span className="font-semibold text-sm text-center">Update Status</span>
              </div>
            </button>

            <button
              onClick={() => setShowPCR(true)}
              className="bg-white border-2 border-green-600 rounded-lg p-4 active:bg-green-50 transition-colors"
            >
              <div className="flex flex-col items-center gap-2">
                <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
                <span className="font-semibold text-sm text-center">Patient Report</span>
              </div>
            </button>

            <button
              onClick={() => setShowInventory(true)}
              className="bg-white border-2 border-purple-600 rounded-lg p-4 active:bg-purple-50 transition-colors"
            >
              <div className="flex flex-col items-center gap-2">
                <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <Package className="h-6 w-6 text-purple-600" />
                </div>
                <span className="font-semibold text-sm text-center">Log Inventory</span>
              </div>
            </button>

            <button
              onClick={() => setShowHandover(true)}
              className="bg-white border-2 border-orange-600 rounded-lg p-4 active:bg-orange-50 transition-colors"
              disabled={currentIncident.status !== 'at_hospital'}
            >
              <div className="flex flex-col items-center gap-2">
                <div className={`h-12 w-12 rounded-full ${
                  currentIncident.status === 'at_hospital' ? 'bg-orange-100' : 'bg-gray-100'
                } flex items-center justify-center`}>
                  <ChevronRight className={`h-6 w-6 ${
                    currentIncident.status === 'at_hospital' ? 'text-orange-600' : 'text-gray-400'
                  }`} />
                </div>
                <span className={`font-semibold text-sm text-center ${
                  currentIncident.status === 'at_hospital' ? '' : 'text-gray-400'
                }`}>
                  Handover
                </span>
              </div>
            </button>
          </div>

          {/* Incident Notes */}
          {currentIncident.notes && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Dispatch Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700">{currentIncident.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Timeline */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {currentIncident.timeline.map((event, index) => (
                  <div key={index} className="flex gap-3 text-sm">
                    <span className="text-gray-500 min-w-[60px]">{event.time}</span>
                    <div className="flex-1">
                      <p className="font-medium">{event.event}</p>
                      <p className="text-xs text-gray-500">{event.user}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        // No active incident
        <div className="p-6 text-center">
          <div className="max-w-sm mx-auto space-y-4">
            <div className="h-24 w-24 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
              <Bell className="h-12 w-12 text-gray-400" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">No Active Incidents</h2>
            <p className="text-gray-600">
              You're on standby. You'll be notified when an incident is assigned to your ambulance.
            </p>
            <div className="pt-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge className="bg-green-600 text-white w-full justify-center py-2">
                    AVAILABLE
                  </Badge>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Offline indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 left-0 right-0 mx-4">
          <div className="bg-yellow-500 text-white p-3 rounded-lg shadow-lg flex items-center gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm font-medium">
              Working offline. Data will sync when connection is restored.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
