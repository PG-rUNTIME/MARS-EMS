import { useState } from 'react';
import { 
  Ambulance, 
  Phone,
  MapPin,
  Clock,
  User,
  Activity,
  AlertCircle,
  CheckCircle2,
  Navigation
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/app/components/ui/dialog';
import { incidents, ambulances, type Incident } from '@/app/utils/mockData';
import { DispatchMap } from './DispatchMap';

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'critical': return '#DC2626';
    case 'high': return '#F59E0B';
    case 'medium': return '#3B82F6';
    case 'low': return '#10B981';
    default: return '#6B7280';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'available': return '#10B981';
    case 'dispatched': return '#F59E0B';
    case 'on_scene': return '#3B82F6';
    case 'transporting': return '#8B5CF6';
    default: return '#6B7280';
  }
};

export function Dispatch() {
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const center: [number, number] = [-17.8292, 31.0522]; // Harare coordinates

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col lg:flex-row overflow-hidden">
      {/* Left Panel - Incident List */}
      <div className="w-full lg:w-96 border-r bg-white overflow-y-auto">
        <div className="p-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold mb-3">Active Incidents</h2>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="w-full bg-red-600 hover:bg-red-700">
                <Phone className="mr-2 h-4 w-4" />
                New Emergency Call
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>New Emergency Call</DialogTitle>
                <DialogDescription>
                  Log a new emergency incident
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Caller Name</Label>
                  <Input placeholder="Enter caller name" />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input type="tel" placeholder="+263..." />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input placeholder="Enter address or landmark" />
                </div>
                <div className="space-y-2">
                  <Label>Incident Type</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select incident type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cardiac">Cardiac Emergency</SelectItem>
                      <SelectItem value="trauma">Trauma</SelectItem>
                      <SelectItem value="medical">Medical Emergency</SelectItem>
                      <SelectItem value="mva">Motor Vehicle Accident</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input placeholder="Additional information..." />
                </div>
                <Button className="w-full bg-red-600 hover:bg-red-700">
                  Create Incident & Dispatch
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="divide-y">
          {incidents.filter(i => i.status !== 'completed').map((incident) => (
            <div
              key={incident.id}
              onClick={() => setSelectedIncident(incident)}
              className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                selectedIncident?.id === incident.id ? 'bg-blue-50' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div 
                    className="h-3 w-3 rounded-full" 
                    style={{ backgroundColor: getPriorityColor(incident.priority) }}
                  />
                  <span className="font-semibold text-sm">{incident.id}</span>
                </div>
                <Badge 
                  variant={incident.status === 'incoming' ? 'destructive' : 'default'}
                  className={
                    incident.status === 'on_scene' ? 'bg-blue-600' :
                    incident.status === 'dispatched' ? 'bg-orange-500' : ''
                  }
                >
                  {incident.status.replace('_', ' ')}
                </Badge>
              </div>
              
              <h3 className="font-medium text-sm mb-1">{incident.type}</h3>
              <div className="space-y-1 text-xs text-gray-600">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{incident.location.address}</span>
                </div>
                {incident.patientInfo.name && (
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>{incident.patientInfo.name}, {incident.patientInfo.age}y</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{new Date(incident.callTime).toLocaleTimeString()}</span>
                </div>
                {incident.assignedAmbulance && (
                  <div className="flex items-center gap-1">
                    <Ambulance className="h-3 w-3" />
                    <span>{incident.assignedAmbulance}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel - Map and Details */}
      <div className="flex-1 flex flex-col">
        {/* Map */}
        <div className="flex-1 relative">
          <DispatchMap
            center={center}
            incidents={incidents.filter(i => i.status !== 'completed')}
            ambulances={ambulances}
          />

          {/* Map Legend */}
          <Card className="absolute bottom-4 right-4 z-[1000] w-64">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Map Legend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-600" />
                <span className="text-xs">Critical Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-orange-500" />
                <span className="text-xs">High Priority</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-green-500" />
                <span className="text-xs">Available Ambulance</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-blue-600" />
                <span className="text-xs">On Scene</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Selected Incident Details */}
        {selectedIncident && (
          <Card className="m-4 max-h-64 overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Incident Details - {selectedIncident.id}</CardTitle>
                <Badge 
                  variant="default"
                  style={{ backgroundColor: getPriorityColor(selectedIncident.priority) }}
                >
                  {selectedIncident.priority} priority
                </Badge>
              </div>
              <CardDescription>{selectedIncident.type}</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="info">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="info">Info</TabsTrigger>
                  <TabsTrigger value="timeline">Timeline</TabsTrigger>
                  <TabsTrigger value="actions">Actions</TabsTrigger>
                </TabsList>
                
                <TabsContent value="info" className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Patient</p>
                      <p className="font-medium">{selectedIncident.patientInfo.name || 'Unknown'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Age / Gender</p>
                      <p className="font-medium">
                        {selectedIncident.patientInfo.age}y / {selectedIncident.patientInfo.gender}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Membership</p>
                      <p className="font-medium text-xs">{selectedIncident.patientInfo.membership || 'None'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Assigned Unit</p>
                      <p className="font-medium">{selectedIncident.assignedAmbulance || 'Not assigned'}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Location</p>
                    <p className="font-medium text-sm">{selectedIncident.location.address}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Notes</p>
                    <p className="text-sm">{selectedIncident.notes}</p>
                  </div>
                </TabsContent>

                <TabsContent value="timeline" className="mt-4">
                  <div className="space-y-3">
                    {selectedIncident.timeline.map((event, index) => (
                      <div key={index} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="h-2 w-2 rounded-full bg-blue-600" />
                          {index < selectedIncident.timeline.length - 1 && (
                            <div className="w-0.5 flex-1 bg-gray-200 my-1" />
                          )}
                        </div>
                        <div className="pb-3 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{event.time}</span>
                            <span className="text-xs text-gray-500">{event.user}</span>
                          </div>
                          <p className="text-sm text-gray-700 mt-1">{event.event}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="actions" className="mt-4 space-y-2">
                  <Button className="w-full" variant="outline">
                    <Navigation className="mr-2 h-4 w-4" />
                    Get Directions
                  </Button>
                  <Button className="w-full" variant="outline">
                    <Phone className="mr-2 h-4 w-4" />
                    Call Patient
                  </Button>
                  <Button className="w-full bg-green-600 hover:bg-green-700">
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Mark On Scene
                  </Button>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700">
                    <Activity className="mr-2 h-4 w-4" />
                    Update Status
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}