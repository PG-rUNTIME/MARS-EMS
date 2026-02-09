import { useState } from 'react';
import { Truck, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Textarea } from '@/app/components/ui/textarea';
import type { Ambulance, AmbulanceType, FuelType, AmbulanceEquipment } from '@/app/types/ambulance';

interface EnrollAmbulanceDialogProps {
  open: boolean;
  onClose: () => void;
  onEnroll: (ambulanceData: Partial<Ambulance>) => void;
}

export function EnrollAmbulanceDialog({ open, onClose, onEnroll }: EnrollAmbulanceDialogProps) {
  const [formData, setFormData] = useState({
    registrationNumber: '',
    callSign: '',
    type: 'BLS' as AmbulanceType,
    make: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    vin: '',
    fuelType: 'diesel' as FuelType,
    baseLocation: 'Harare Central Base',
    baseId: 'BASE-001',
    crewCapacity: 3,
    patientCapacity: 1,
    mileage: 0,
    lastServiceDate: '',
    nextServiceDate: '',
    insuranceExpiry: '',
    licenseExpiry: '',
    gpsTrackerId: '',
    notes: '',
    equipment: {
      defibrillator: true,
      ventilator: false,
      oxygenSystem: true,
      stretcherSystem: true,
      spineBoard: true,
      traumaKit: true,
      obstetricKit: false,
      pediatricKit: true,
      medications: true,
    } as AmbulanceEquipment,
  });

  const handleSubmit = () => {
    onEnroll(formData);
    // Reset form
    setFormData({
      registrationNumber: '',
      callSign: '',
      type: 'BLS',
      make: '',
      model: '',
      year: new Date().getFullYear(),
      color: '',
      vin: '',
      fuelType: 'diesel',
      baseLocation: 'Harare Central Base',
      baseId: 'BASE-001',
      crewCapacity: 3,
      patientCapacity: 1,
      mileage: 0,
      lastServiceDate: '',
      nextServiceDate: '',
      insuranceExpiry: '',
      licenseExpiry: '',
      gpsTrackerId: '',
      notes: '',
      equipment: {
        defibrillator: true,
        ventilator: false,
        oxygenSystem: true,
        stretcherSystem: true,
        spineBoard: true,
        traumaKit: true,
        obstetricKit: false,
        pediatricKit: true,
        medications: true,
      },
    });
  };

  const toggleEquipment = (key: keyof AmbulanceEquipment) => {
    setFormData(prev => ({
      ...prev,
      equipment: {
        ...prev.equipment,
        [key]: !prev.equipment[key],
      },
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-red-600" />
            Enroll New Ambulance
          </DialogTitle>
          <DialogDescription>
            Add a new ambulance to the MARS EMS fleet
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="specs">Specifications</TabsTrigger>
            <TabsTrigger value="equipment">Equipment</TabsTrigger>
            <TabsTrigger value="compliance">Compliance</TabsTrigger>
          </TabsList>

          {/* Basic Information */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="registrationNumber">Registration Number *</Label>
                <Input
                  id="registrationNumber"
                  placeholder="e.g., ZW-MARS-006"
                  value={formData.registrationNumber}
                  onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="callSign">Call Sign *</Label>
                <Input
                  id="callSign"
                  placeholder="e.g., MARS-06"
                  value={formData.callSign}
                  onChange={(e) => setFormData({ ...formData, callSign: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="type">Ambulance Type *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value as AmbulanceType })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BLS">BLS - Basic Life Support</SelectItem>
                    <SelectItem value="ALS">ALS - Advanced Life Support</SelectItem>
                    <SelectItem value="critical-care">Critical Care Transport</SelectItem>
                    <SelectItem value="neonatal">Neonatal Transport</SelectItem>
                    <SelectItem value="rescue">Rescue/Extraction</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="baseLocation">Base Location *</Label>
                <Select
                  value={formData.baseLocation}
                  onValueChange={(value) => setFormData({ ...formData, baseLocation: value })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Harare Central Base">Harare Central Base</SelectItem>
                    <SelectItem value="Bulawayo Base">Bulawayo Base</SelectItem>
                    <SelectItem value="Mutare Base">Mutare Base</SelectItem>
                    <SelectItem value="Gweru Base">Gweru Base</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="crewCapacity">Crew Capacity *</Label>
                <Input
                  id="crewCapacity"
                  type="number"
                  min="2"
                  max="6"
                  value={formData.crewCapacity}
                  onChange={(e) => setFormData({ ...formData, crewCapacity: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="patientCapacity">Patient Capacity *</Label>
                <Input
                  id="patientCapacity"
                  type="number"
                  min="1"
                  max="4"
                  value={formData.patientCapacity}
                  onChange={(e) => setFormData({ ...formData, patientCapacity: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any additional notes about this ambulance..."
                className="mt-1.5"
                rows={3}
              />
            </div>
          </TabsContent>

          {/* Specifications */}
          <TabsContent value="specs" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="make">Make *</Label>
                <Input
                  id="make"
                  placeholder="e.g., Mercedes-Benz"
                  value={formData.make}
                  onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="model">Model *</Label>
                <Input
                  id="model"
                  placeholder="e.g., Sprinter"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="year">Year *</Label>
                <Input
                  id="year"
                  type="number"
                  min="2000"
                  max={new Date().getFullYear() + 1}
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="color">Color *</Label>
                <Input
                  id="color"
                  placeholder="e.g., White"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="fuelType">Fuel Type *</Label>
                <Select
                  value={formData.fuelType}
                  onValueChange={(value) => setFormData({ ...formData, fuelType: value as FuelType })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diesel">Diesel</SelectItem>
                    <SelectItem value="petrol">Petrol</SelectItem>
                    <SelectItem value="electric">Electric</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="vin">VIN (Vehicle Identification Number) *</Label>
                <Input
                  id="vin"
                  placeholder="17-character VIN"
                  value={formData.vin}
                  onChange={(e) => setFormData({ ...formData, vin: e.target.value })}
                  className="mt-1.5"
                  maxLength={17}
                />
              </div>

              <div>
                <Label htmlFor="mileage">Current Mileage (km)</Label>
                <Input
                  id="mileage"
                  type="number"
                  min="0"
                  value={formData.mileage}
                  onChange={(e) => setFormData({ ...formData, mileage: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="gpsTrackerId">GPS Tracker ID</Label>
              <Input
                id="gpsTrackerId"
                placeholder="e.g., GPS-006"
                value={formData.gpsTrackerId}
                onChange={(e) => setFormData({ ...formData, gpsTrackerId: e.target.value })}
                className="mt-1.5"
              />
            </div>
          </TabsContent>

          {/* Equipment */}
          <TabsContent value="equipment" className="space-y-4 mt-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-blue-900">
                Select the medical equipment installed in this ambulance
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {Object.entries(formData.equipment).map(([key, value]) => (
                <div key={key} className="flex items-center space-x-2 p-3 bg-white border border-gray-200 rounded-lg">
                  <Checkbox
                    id={key}
                    checked={value}
                    onCheckedChange={() => toggleEquipment(key as keyof AmbulanceEquipment)}
                  />
                  <label
                    htmlFor={key}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                  >
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </label>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Compliance */}
          <TabsContent value="compliance" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="lastServiceDate">Last Service Date</Label>
                <Input
                  id="lastServiceDate"
                  type="date"
                  value={formData.lastServiceDate}
                  onChange={(e) => setFormData({ ...formData, lastServiceDate: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="nextServiceDate">Next Service Date</Label>
                <Input
                  id="nextServiceDate"
                  type="date"
                  value={formData.nextServiceDate}
                  onChange={(e) => setFormData({ ...formData, nextServiceDate: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="insuranceExpiry">Insurance Expiry Date *</Label>
                <Input
                  id="insuranceExpiry"
                  type="date"
                  value={formData.insuranceExpiry}
                  onChange={(e) => setFormData({ ...formData, insuranceExpiry: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="licenseExpiry">License Expiry Date *</Label>
                <Input
                  id="licenseExpiry"
                  type="date"
                  value={formData.licenseExpiry}
                  onChange={(e) => setFormData({ ...formData, licenseExpiry: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
            disabled={
              !formData.registrationNumber ||
              !formData.callSign ||
              !formData.make ||
              !formData.model ||
              !formData.vin ||
              !formData.insuranceExpiry ||
              !formData.licenseExpiry
            }
          >
            <Plus className="h-4 w-4 mr-2" />
            Enroll Ambulance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
