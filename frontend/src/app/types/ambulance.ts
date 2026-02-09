// Types for ambulance management

export type AmbulanceStatus = 'active' | 'in-service' | 'suspended' | 'disposed';
export type AmbulanceType = 'BLS' | 'ALS' | 'critical-care' | 'neonatal' | 'rescue';
export type FuelType = 'diesel' | 'petrol' | 'electric' | 'hybrid';

export interface AmbulanceEquipment {
  defibrillator: boolean;
  ventilator: boolean;
  oxygenSystem: boolean;
  stretcherSystem: boolean;
  spineBoard: boolean;
  traumaKit: boolean;
  obstetricKit: boolean;
  pediatricKit: boolean;
  medications: boolean;
}

export interface ServiceRecord {
  id: string;
  type: 'routine-maintenance' | 'repair' | 'inspection' | 'equipment-upgrade';
  startDate: string;
  endDate?: string;
  description: string;
  cost?: number;
  serviceProvider: string;
  status: 'scheduled' | 'in-progress' | 'completed';
}

export interface Ambulance {
  id: string;
  registrationNumber: string;
  callSign: string;
  type: AmbulanceType;
  status: AmbulanceStatus;
  make: string;
  model: string;
  year: number;
  color: string;
  vin: string; // Vehicle Identification Number
  fuelType: FuelType;
  baseLocation: string;
  baseId: string;
  crewCapacity: number;
  patientCapacity: number;
  equipment: AmbulanceEquipment;
  mileage: number;
  lastServiceDate?: string;
  nextServiceDate?: string;
  insuranceExpiry?: string;
  licenseExpiry?: string;
  gpsTrackerId?: string;
  serviceRecords: ServiceRecord[];
  enrolledDate: string;
  enrolledBy: string;
  suspendedDate?: string;
  suspendedReason?: string;
  suspendedBy?: string;
  disposedDate?: string;
  disposedReason?: string;
  disposedBy?: string;
  notes?: string;
  totalIncidents: number;
  totalKmDriven: number;
}

export interface AmbulanceStats {
  total: number;
  active: number;
  inService: number;
  suspended: number;
  disposed: number;
  byType: Record<AmbulanceType, number>;
}
