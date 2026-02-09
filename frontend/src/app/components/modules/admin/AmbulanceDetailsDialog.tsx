import { Truck, Calendar, MapPin, Gauge, Users, CheckCircle2, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent } from '@/app/components/ui/card';
import type { Ambulance } from '@/app/types/ambulance';

interface AmbulanceDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  ambulance: Ambulance;
}

export function AmbulanceDetailsDialog({ open, onClose, ambulance }: AmbulanceDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-red-600" />
            Ambulance Details
          </DialogTitle>
          <DialogDescription>
            {ambulance.callSign} • {ambulance.registrationNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Vehicle Information */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Vehicle Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-600">Make & Model</p>
                  <p className="text-sm font-semibold">{ambulance.make} {ambulance.model}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Year</p>
                  <p className="text-sm font-semibold">{ambulance.year}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Color</p>
                  <p className="text-sm font-semibold">{ambulance.color}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">VIN</p>
                  <p className="text-sm font-semibold font-mono">{ambulance.vin}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Fuel Type</p>
                  <p className="text-sm font-semibold capitalize">{ambulance.fuelType}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Type</p>
                  <Badge className="mt-1">{ambulance.type.toUpperCase()}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Operational Details */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Operational Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-600">Base Location</p>
                    <p className="text-sm font-semibold">{ambulance.baseLocation}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-600">Crew Capacity</p>
                    <p className="text-sm font-semibold">{ambulance.crewCapacity} personnel</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-600">Patient Capacity</p>
                    <p className="text-sm font-semibold">{ambulance.patientCapacity} patients</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-600">Total Mileage</p>
                    <p className="text-sm font-semibold">{ambulance.mileage.toLocaleString()} km</p>
                  </div>
                </div>
                {ambulance.gpsTrackerId && (
                  <div>
                    <p className="text-xs text-gray-600">GPS Tracker ID</p>
                    <p className="text-sm font-semibold">{ambulance.gpsTrackerId}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Equipment */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Medical Equipment</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(ambulance.equipment).map(([key, value]) => (
                  <div key={key} className="flex items-center gap-2">
                    {value ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-300" />
                    )}
                    <span className={`text-sm ${value ? 'text-gray-900' : 'text-gray-400'}`}>
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Service & Compliance */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Service & Compliance</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-600">Last Service</p>
                    <p className="text-sm font-semibold">{ambulance.lastServiceDate || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-600">Next Service</p>
                    <p className="text-sm font-semibold">{ambulance.nextServiceDate || 'Not scheduled'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Insurance Expiry</p>
                  <p className="text-sm font-semibold">{ambulance.insuranceExpiry || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">License Expiry</p>
                  <p className="text-sm font-semibold">{ambulance.licenseExpiry || 'N/A'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Statistics */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Performance Statistics</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">{ambulance.totalIncidents}</p>
                  <p className="text-xs text-gray-600 mt-1">Total Incidents</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">{ambulance.totalKmDriven.toLocaleString()}</p>
                  <p className="text-xs text-gray-600 mt-1">KM Driven</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <p className="text-2xl font-bold text-purple-600">
                    {(new Date().getFullYear() - ambulance.year).toFixed(0)}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Years in Service</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Enrollment Info */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Enrollment Information</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Enrolled Date</span>
                  <span className="text-sm font-semibold">{ambulance.enrolledDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Enrolled By</span>
                  <span className="text-sm font-semibold">{ambulance.enrolledBy}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          {ambulance.notes && (
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold mb-2">Notes</h3>
                <p className="text-sm text-gray-700">{ambulance.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
