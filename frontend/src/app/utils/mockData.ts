// Mock Data for MARS EMS Management Platform

export type UserRole = 'dispatcher' | 'paramedic' | 'crew_lead' | 'inventory_officer' | 'finance_officer' | 'operations_manager' | 'compliance_officer' | 'admin';

export type IncidentStatus = 'incoming' | 'dispatched' | 'en_route' | 'on_scene' | 'transporting' | 'at_hospital' | 'completed' | 'cancelled';
export type AmbulanceStatus = 'available' | 'dispatched' | 'on_scene' | 'transporting' | 'out_of_service';
export type CrewStatus = 'on_duty' | 'off_duty' | 'on_call' | 'in_incident';
export type ClaimStatus = 'draft' | 'submitted' | 'pending' | 'approved' | 'paid' | 'disputed' | 'rejected';
export type DocumentType = 'call_sheet' | 'patient_care_report' | 'transfer_form' | 'assessment_form' | 'claim_form' | 'roadside_assistance' | 'inventory_form' | 'incident_report';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  phone: string;
  avatar: string;
  status: CrewStatus;
  base: string;
}

export interface Ambulance {
  id: string;
  callSign: string;
  status: AmbulanceStatus;
  type: 'ALS' | 'BLS' | 'Critical Care' | 'Rapid Response';
  location: { lat: number; lng: number };
  crew: string[];
  base: string;
  lastMaintenance: string;
}

export interface Incident {
  id: string;
  callTime: string;
  status: IncidentStatus;
  priority: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  location: { lat: number; lng: number; address: string };
  patientInfo: {
    name?: string;
    age?: number;
    gender?: string;
    membership?: string;
  };
  assignedAmbulance?: string;
  crew?: string[];
  description: string; // Emergency call summary from initial 911/emergency call
  notes: string;
  timeline: Array<{ time: string; event: string; user: string }>;
  patientCareReport?: {
    chiefComplaint: string;
    presentingCondition: string;
    vitals: {
      bloodPressure: string;
      heartRate: number;
      respiratoryRate: number;
      oxygenSaturation: number;
      temperature: number;
      glucoseLevel?: number;
    };
    patientHistory: {
      allergies: string[];
      medications: string[];
      medicalConditions: string[];
    };
    physicalExam: string;
    treatmentProvided: string[];
    medicationsAdministered: Array<{
      medication: string;
      dose: string;
      route: string;
      time: string;
    }>;
    patientDisposition: string;
    responseTime: string;
    arrivalTime: string;
    departureTime: string;
    hospitalArrivalTime?: string;
  };
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: 'medical' | 'equipment' | 'consumable' | 'medication';
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  expiryDate?: string;
  location: string;
  supplier: string;
  cost: number;
  lastUpdated: string;
  batches?: InventoryBatch[];
}

export interface InventoryBatch {
  id: string;
  itemId: string;
  batchNumber: string;
  lotNumber: string;
  quantity: number;
  expiryDate: string;
  receivedDate: string;
  supplier: string;
  location: 'warehouse' | 'base' | 'ambulance';
  storageLocation: string;
  status: 'valid' | 'expiring_soon' | 'expired';
  ambulanceId?: string;
}

export interface DispatchRecord {
  id: string;
  dispatchType: 'ambulance' | 'base' | 'event';
  itemId: string;
  itemName: string;
  batchId: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  sourceLocation: string;
  destinationId: string;
  destinationType: 'ambulance' | 'base' | 'event';
  destinationName: string;
  dispatchedBy: string;
  dispatchedAt: string;
  reason?: string;
  status: 'pending' | 'completed' | 'returned' | 'used';
  notes?: string;
}

export interface AmbulanceInventory {
  ambulanceId: string;
  items: {
    itemId: string;
    itemName: string;
    category: string;
    batches: {
      batchId: string;
      batchNumber: string;
      quantity: number;
      expiryDate: string;
      status: 'valid' | 'expiring_soon' | 'expired';
      daysUntilExpiry: number;
    }[];
    totalQuantity: number;
  }[];
  lastUpdated: string;
}

export interface Claim {
  id: string;
  incidentId: string;
  patientName: string;
  membershipNumber: string;
  provider: 'Health 263' | 'Ecosure' | 'Corporate' | 'Self-Pay';
  amount: number;
  status: ClaimStatus;
  submittedDate: string;
  submittedBy: string;
  documents: string[];
  notes: string;
}

export interface Document {
  id: string;
  type: DocumentType;
  title: string;
  incidentId?: string;
  patientName?: string;
  createdDate: string;
  createdBy: string;
  status: 'draft' | 'completed' | 'archived';
  tags: string[];
  fileUrl: string;
}

export interface BaseLocation {
  id: string;
  name: string;
  code: string;
  type: 'central' | 'regional' | 'satellite';
  address: string;
  city: string;
  region: string;
  phone: string;
  email: string;
  manager: string;
  capacity: number;
  ambulanceCount: number;
  staffCount: number;
  status: 'active' | 'inactive';
  coordinates: { lat: number; lng: number };
  operatingHours: string;
  createdAt: string;
}

// Mock Current User
export const currentUser: User = {
  id: 'U001',
  name: 'Dr. Sarah Ncube',
  role: 'operations_manager',
  email: 'sarah.ncube@marsems.co.zw',
  phone: '+263 77 123 4567',
  avatar: 'SN',
  status: 'on_duty',
  base: 'Harare Central'
};

// Mock Ambulances
export const ambulances: Ambulance[] = [
  {
    id: 'AMB001',
    callSign: 'MARS-01',
    status: 'available',
    type: 'ALS',
    location: { lat: -17.8292, lng: 31.0522 },
    crew: ['U002', 'U003'],
    base: 'Harare Central',
    lastMaintenance: '2026-01-10'
  },
  {
    id: 'AMB002',
    callSign: 'MARS-02',
    status: 'dispatched',
    type: 'BLS',
    location: { lat: -17.8356, lng: 31.0419 },
    crew: ['U004', 'U005'],
    base: 'Harare Central',
    lastMaintenance: '2026-01-12'
  },
  {
    id: 'AMB003',
    callSign: 'MARS-03',
    status: 'on_scene',
    type: 'Critical Care',
    location: { lat: -17.8145, lng: 31.0494 },
    crew: ['U006', 'U007'],
    base: 'Harare Central',
    lastMaintenance: '2026-01-08'
  },
  {
    id: 'AMB004',
    callSign: 'MARS-04',
    status: 'transporting',
    type: 'ALS',
    location: { lat: -17.8400, lng: 31.0800 },
    crew: ['U008', 'U009'],
    base: 'Harare Central',
    lastMaintenance: '2026-01-14'
  },
  {
    id: 'AMB005',
    callSign: 'MARS-05',
    status: 'available',
    type: 'Rapid Response',
    location: { lat: -20.1500, lng: 28.5833 },
    crew: ['U010', 'U011'],
    base: 'Bulawayo',
    lastMaintenance: '2026-01-11'
  }
];

// Mock Incidents
export const incidents: Incident[] = [
  {
    id: 'INC001',
    callTime: '2026-01-16T08:15:00Z',
    status: 'dispatched',
    priority: 'critical',
    type: 'Cardiac Arrest',
    location: { lat: -17.8356, lng: 31.0419, address: '123 Samora Machel Ave, Harare' },
    patientInfo: {
      name: 'John Moyo',
      age: 58,
      gender: 'Male',
      membership: 'Health 263 - 123456789'
    },
    assignedAmbulance: 'AMB002',
    crew: ['U004', 'U005'],
    description: 'Caller reports 58-year-old male experiencing severe chest pain radiating to left arm, shortness of breath, and profuse sweating. Patient is conscious but appears distressed. Wife states he has a history of hypertension. Requesting immediate ambulance assistance.',
    notes: 'Patient experiencing chest pain and shortness of breath',
    timeline: [
      { time: '08:15', event: 'Call received', user: 'Dispatcher 1' },
      { time: '08:17', event: 'MARS-02 dispatched', user: 'Dispatcher 1' },
      { time: '08:25', event: 'En route to scene', user: 'Crew MARS-02' }
    ]
  },
  {
    id: 'INC002',
    callTime: '2026-01-16T09:30:00Z',
    status: 'on_scene',
    priority: 'high',
    type: 'Motor Vehicle Accident',
    location: { lat: -17.8145, lng: 31.0494, address: 'Borrowdale Road & Harare Drive' },
    patientInfo: {
      name: 'Mary Chikwanha',
      age: 34,
      gender: 'Female',
      membership: 'Ecosure - ECO987654'
    },
    assignedAmbulance: 'AMB003',
    crew: ['U006', 'U007'],
    description: 'Witness reporting two-vehicle collision at intersection. One female patient appears trapped in driver seat with visible injuries. Patient is conscious and responsive but complaining of severe leg pain. Second vehicle occupants appear uninjured. Fire department has been notified for extrication. Heavy traffic in the area.',
    notes: 'Two-vehicle collision, patient trapped',
    timeline: [
      { time: '09:30', event: 'Call received', user: 'Dispatcher 2' },
      { time: '09:32', event: 'MARS-03 dispatched', user: 'Dispatcher 2' },
      { time: '09:40', event: 'On scene', user: 'Crew MARS-03' },
      { time: '09:45', event: 'Patient assessment ongoing', user: 'Crew MARS-03' }
    ]
  },
  {
    id: 'INC003',
    callTime: '2026-01-16T07:00:00Z',
    status: 'completed',
    priority: 'medium',
    type: 'Medical Emergency',
    location: { lat: -17.8200, lng: 31.0350, address: '45 Kwame Nkrumah Ave, Harare' },
    patientInfo: {
      name: 'Trust Ndlovu',
      age: 45,
      gender: 'Male',
      membership: 'Corporate - ABC Corp'
    },
    assignedAmbulance: 'AMB001',
    crew: ['U002', 'U003'],
    description: 'Family member calling for 45-year-old diabetic male found confused and disoriented this morning. Patient is sweating heavily and unable to recognize family members. Caller states patient is a known diabetic on insulin and has not eaten since last night. Patient is awake but very confused. Requesting immediate medical assistance.',
    notes: 'Diabetic emergency - patient stabilized and transported',
    timeline: [
      { time: '07:00', event: 'Call received', user: 'Dispatcher 1' },
      { time: '07:02', event: 'MARS-01 dispatched', user: 'Dispatcher 1' },
      { time: '07:10', event: 'On scene', user: 'Crew MARS-01' },
      { time: '07:25', event: 'Patient loaded', user: 'Crew MARS-01' },
      { time: '07:35', event: 'Arrived at hospital', user: 'Crew MARS-01' },
      { time: '07:50', event: 'Handover complete', user: 'Crew MARS-01' }
    ],
    patientCareReport: {
      chiefComplaint: 'Altered mental status and confusion',
      presentingCondition: 'Patient found by family members in confused state, sweating profusely. Patient is a known diabetic on insulin therapy. Last meal was 8 hours ago.',
      vitals: {
        bloodPressure: '110/70',
        heartRate: 92,
        respiratoryRate: 18,
        oxygenSaturation: 98,
        temperature: 36.8,
        glucoseLevel: 2.8
      },
      patientHistory: {
        allergies: ['Penicillin'],
        medications: ['Insulin (Humalog)', 'Metformin 500mg twice daily'],
        medicalConditions: ['Type 2 Diabetes Mellitus', 'Hypertension']
      },
      physicalExam: 'Patient alert but confused, diaphoretic, pale skin, tremors in hands. PEARL, no focal neurological deficits. Chest clear bilaterally. Abdomen soft, non-tender. No visible injuries.',
      treatmentProvided: [
        'Obtained IV access - 18G left antecubital',
        'Administered 50ml D50W IV push',
        'Continuous glucose monitoring',
        'Oxygen via nasal cannula at 2L/min',
        'Patient reassessment every 5 minutes'
      ],
      medicationsAdministered: [
        {
          medication: '50% Dextrose (D50W)',
          dose: '50ml',
          route: 'IV Push',
          time: '07:15'
        }
      ],
      patientDisposition: 'Transported to Parirenyatwa Hospital Emergency Department. Patient mental status improved significantly post-treatment. Glucose level increased to 6.2 mmol/L on arrival. Handover completed to Dr. Chipo Moyo.',
      responseTime: '07:02',
      arrivalTime: '07:10',
      departureTime: '07:25',
      hospitalArrivalTime: '07:35'
    }
  }
];

// Mock Inventory Items
export const inventoryItems: InventoryItem[] = [
  {
    id: 'INV001',
    name: 'IV Cannula (18G)',
    sku: 'IVC18G',
    category: 'medical',
    currentStock: 45,
    minStock: 50,
    maxStock: 200,
    unit: 'pieces',
    expiryDate: '2027-06-30',
    location: 'Harare Central - Medical Store',
    supplier: 'MedSupply Zimbabwe',
    cost: 2.50,
    lastUpdated: '2026-01-15T14:30:00Z',
    batches: [
      {
        id: 'B001',
        itemId: 'INV001',
        batchNumber: 'B001',
        lotNumber: 'L001',
        quantity: 45,
        expiryDate: '2027-06-30',
        receivedDate: '2026-01-15T14:30:00Z',
        supplier: 'MedSupply Zimbabwe',
        location: 'base',
        storageLocation: 'Harare Central - Medical Store',
        status: 'valid'
      }
    ]
  },
  {
    id: 'INV002',
    name: 'Adrenaline 1mg/ml',
    sku: 'ADREN1MG',
    category: 'medication',
    currentStock: 120,
    minStock: 100,
    maxStock: 300,
    unit: 'vials',
    expiryDate: '2026-08-15',
    location: 'Harare Central - Pharmacy',
    supplier: 'PharmaCare Ltd',
    cost: 3.75,
    lastUpdated: '2026-01-14T09:00:00Z',
    batches: [
      {
        id: 'B002',
        itemId: 'INV002',
        batchNumber: 'B002',
        lotNumber: 'L002',
        quantity: 120,
        expiryDate: '2026-08-15',
        receivedDate: '2026-01-14T09:00:00Z',
        supplier: 'PharmaCare Ltd',
        location: 'base',
        storageLocation: 'Harare Central - Pharmacy',
        status: 'valid'
      }
    ]
  },
  {
    id: 'INV003',
    name: 'Oxygen Cylinder (D-Type)',
    sku: 'OXYDTYPE',
    category: 'equipment',
    currentStock: 8,
    minStock: 10,
    maxStock: 25,
    unit: 'units',
    location: 'Harare Central - Equipment Bay',
    supplier: 'OxyTech Zimbabwe',
    cost: 150.00,
    lastUpdated: '2026-01-10T11:00:00Z',
    batches: [
      {
        id: 'B003',
        itemId: 'INV003',
        batchNumber: 'B003',
        lotNumber: 'L003',
        quantity: 8,
        expiryDate: '2026-01-10T11:00:00Z',
        receivedDate: '2026-01-10T11:00:00Z',
        supplier: 'OxyTech Zimbabwe',
        location: 'base',
        storageLocation: 'Harare Central - Equipment Bay',
        status: 'valid'
      }
    ]
  },
  {
    id: 'INV004',
    name: 'Sterile Gauze Pads',
    sku: 'GAUZEPADS',
    category: 'consumable',
    currentStock: 500,
    minStock: 200,
    maxStock: 1000,
    unit: 'packs',
    expiryDate: '2028-12-31',
    location: 'Harare Central - Medical Store',
    supplier: 'MedSupply Zimbabwe',
    cost: 0.85,
    lastUpdated: '2026-01-16T08:00:00Z',
    batches: [
      {
        id: 'B004',
        itemId: 'INV004',
        batchNumber: 'B004',
        lotNumber: 'L004',
        quantity: 500,
        expiryDate: '2028-12-31',
        receivedDate: '2026-01-16T08:00:00Z',
        supplier: 'MedSupply Zimbabwe',
        location: 'base',
        storageLocation: 'Harare Central - Medical Store',
        status: 'valid'
      }
    ]
  },
  {
    id: 'INV005',
    name: 'Defibrillator Pads',
    sku: 'DEFPADS',
    category: 'medical',
    currentStock: 15,
    minStock: 20,
    maxStock: 60,
    unit: 'pairs',
    expiryDate: '2027-03-31',
    location: 'Harare Central - Equipment Bay',
    supplier: 'CardioMed Supplies',
    cost: 45.00,
    lastUpdated: '2026-01-12T15:30:00Z',
    batches: [
      {
        id: 'B005',
        itemId: 'INV005',
        batchNumber: 'B005',
        lotNumber: 'L005',
        quantity: 15,
        expiryDate: '2027-03-31',
        receivedDate: '2026-01-12T15:30:00Z',
        supplier: 'CardioMed Supplies',
        location: 'base',
        storageLocation: 'Harare Central - Equipment Bay',
        status: 'valid'
      }
    ]
  }
];

// Mock Claims
export const claims: Claim[] = [
  {
    id: 'CLM001',
    incidentId: 'INC003',
    patientName: 'Trust Ndlovu',
    membershipNumber: 'ABC-CORP-12345',
    provider: 'Corporate',
    amount: 450.00,
    status: 'submitted',
    submittedDate: '2026-01-16T10:00:00Z',
    submittedBy: 'U012',
    documents: ['DOC001', 'DOC002'],
    notes: 'Emergency medical transport and treatment'
  },
  {
    id: 'CLM002',
    incidentId: 'INC001',
    patientName: 'John Moyo',
    membershipNumber: 'H263-123456789',
    provider: 'Health 263',
    amount: 680.00,
    status: 'pending',
    submittedDate: '2026-01-15T16:30:00Z',
    submittedBy: 'U012',
    documents: ['DOC003', 'DOC004'],
    notes: 'Cardiac emergency response and transport'
  },
  {
    id: 'CLM003',
    incidentId: 'INC002',
    patientName: 'Mary Chikwanha',
    membershipNumber: 'ECO-987654',
    provider: 'Ecosure',
    amount: 1250.00,
    status: 'approved',
    submittedDate: '2026-01-14T09:00:00Z',
    submittedBy: 'U013',
    documents: ['DOC005', 'DOC006', 'DOC007'],
    notes: 'MVA with extrication and advanced life support'
  }
];

// Mock Documents
export const documents: Document[] = [
  {
    id: 'DOC001',
    type: 'patient_care_report',
    title: 'Patient Care Report - Trust Ndlovu',
    incidentId: 'INC003',
    patientName: 'Trust Ndlovu',
    createdDate: '2026-01-16T08:00:00Z',
    createdBy: 'U002',
    status: 'completed',
    tags: ['diabetic emergency', 'completed'],
    fileUrl: '#'
  },
  {
    id: 'DOC002',
    type: 'call_sheet',
    title: 'Call Sheet - INC003',
    incidentId: 'INC003',
    patientName: 'Trust Ndlovu',
    createdDate: '2026-01-16T07:00:00Z',
    createdBy: 'U001',
    status: 'completed',
    tags: ['call sheet', 'harare central'],
    fileUrl: '#'
  },
  {
    id: 'DOC003',
    type: 'patient_care_report',
    title: 'Patient Care Report - John Moyo',
    incidentId: 'INC001',
    patientName: 'John Moyo',
    createdDate: '2026-01-16T08:30:00Z',
    createdBy: 'U004',
    status: 'draft',
    tags: ['cardiac arrest', 'in progress'],
    fileUrl: '#'
  }
];

// Dashboard Statistics
export interface DashboardStats {
  activeIncidents: number;
  availableAmbulances: number;
  crewOnDuty: number;
  responseTime: string;
  incidentsToday: number;
  incidentsThisWeek: number;
  incidentsThisMonth: number;
  avgResponseTime: number;
  claimsPending: number;
  claimsApproved: number;
  lowStockItems: number;
  expiringItems: number;
}

export const dashboardStats: DashboardStats = {
  activeIncidents: 2,
  availableAmbulances: 2,
  crewOnDuty: 24,
  responseTime: '8.5 min',
  incidentsToday: 12,
  incidentsThisWeek: 76,
  incidentsThisMonth: 289,
  avgResponseTime: 8.5,
  claimsPending: 5,
  claimsApproved: 32,
  lowStockItems: 3,
  expiringItems: 2
};

// Chart Data
export const incidentTrendData = [
  { month: 'Jul', incidents: 245 },
  { month: 'Aug', incidents: 278 },
  { month: 'Sep', incidents: 312 },
  { month: 'Oct', incidents: 298 },
  { month: 'Nov', incidents: 334 },
  { month: 'Dec', incidents: 356 },
  { month: 'Jan', incidents: 289 }
];

export const incidentTypeData = [
  { type: 'Medical Emergency', count: 145, percentage: 50 },
  { type: 'Trauma', count: 87, percentage: 30 },
  { type: 'Cardiac', count: 43, percentage: 15 },
  { type: 'Other', count: 14, percentage: 5 }
];

export const responseTimeData = [
  { hour: '00:00', time: 7.2 },
  { hour: '04:00', time: 6.8 },
  { hour: '08:00', time: 9.5 },
  { hour: '12:00', time: 10.2 },
  { hour: '16:00', time: 11.5 },
  { hour: '20:00', time: 8.9 }
];

// Mock Inventory Batches with expiry tracking
export const inventoryBatches: InventoryBatch[] = [
  {
    id: 'BATCH001',
    itemId: 'INV002',
    batchNumber: 'ADR-2024-001',
    lotNumber: 'LOT-ADR-001',
    quantity: 50,
    expiryDate: '2026-03-15',
    receivedDate: '2024-12-01',
    supplier: 'PharmaCare Ltd',
    location: 'warehouse',
    storageLocation: 'Harare Central - Pharmacy',
    status: 'expiring_soon'
  },
  {
    id: 'BATCH002',
    itemId: 'INV002',
    batchNumber: 'ADR-2025-002',
    lotNumber: 'LOT-ADR-002',
    quantity: 70,
    expiryDate: '2026-08-15',
    receivedDate: '2025-01-10',
    supplier: 'PharmaCare Ltd',
    location: 'base',
    storageLocation: 'Harare Central - Pharmacy',
    status: 'valid'
  },
  {
    id: 'BATCH003',
    itemId: 'INV001',
    batchNumber: 'IVC-2025-001',
    lotNumber: 'LOT-IVC-001',
    quantity: 100,
    expiryDate: '2027-06-30',
    receivedDate: '2025-06-15',
    supplier: 'MedSupply Zimbabwe',
    location: 'warehouse',
    storageLocation: 'Harare Central - Medical Store',
    status: 'valid'
  },
  {
    id: 'BATCH004',
    itemId: 'INV001',
    batchNumber: 'IVC-2024-002',
    lotNumber: 'LOT-IVC-002',
    quantity: 45,
    expiryDate: '2026-12-31',
    receivedDate: '2024-12-20',
    supplier: 'MedSupply Zimbabwe',
    location: 'base',
    storageLocation: 'Harare Central - Medical Store',
    status: 'valid'
  },
  {
    id: 'BATCH005',
    itemId: 'INV005',
    batchNumber: 'DEF-2024-001',
    lotNumber: 'LOT-DEF-001',
    quantity: 15,
    expiryDate: '2026-02-28',
    receivedDate: '2024-11-01',
    supplier: 'CardioMed Supplies',
    location: 'base',
    storageLocation: 'Harare Central - Equipment Bay',
    status: 'expiring_soon'
  },
  {
    id: 'BATCH006',
    itemId: 'INV004',
    batchNumber: 'GAU-2025-001',
    lotNumber: 'LOT-GAU-001',
    quantity: 300,
    expiryDate: '2028-12-31',
    receivedDate: '2025-01-05',
    supplier: 'MedSupply Zimbabwe',
    location: 'warehouse',
    storageLocation: 'Harare Central - Medical Store',
    status: 'valid'
  },
  {
    id: 'BATCH007',
    itemId: 'INV004',
    batchNumber: 'GAU-2024-002',
    lotNumber: 'LOT-GAU-002',
    quantity: 200,
    expiryDate: '2027-06-30',
    receivedDate: '2024-06-15',
    supplier: 'MedSupply Zimbabwe',
    location: 'base',
    storageLocation: 'Harare Central - Medical Store',
    status: 'valid'
  }
];

// Mock Dispatch Records
export const dispatchRecords: DispatchRecord[] = [
  {
    id: 'DISP001',
    dispatchType: 'ambulance',
    itemId: 'INV002',
    itemName: 'Adrenaline 1mg/ml',
    batchId: 'BATCH002',
    batchNumber: 'ADR-2025-002',
    quantity: 10,
    expiryDate: '2026-08-15',
    sourceLocation: 'Harare Central - Pharmacy',
    destinationId: 'AMB001',
    destinationType: 'ambulance',
    destinationName: 'MARS-01',
    dispatchedBy: 'Sarah Ncube',
    dispatchedAt: '2026-01-10T08:00:00Z',
    status: 'completed',
    notes: 'Standard ALS restocking'
  },
  {
    id: 'DISP002',
    dispatchType: 'ambulance',
    itemId: 'INV001',
    itemName: 'IV Cannula (18G)',
    batchId: 'BATCH003',
    batchNumber: 'IVC-2025-001',
    quantity: 20,
    expiryDate: '2027-06-30',
    sourceLocation: 'Harare Central - Medical Store',
    destinationId: 'AMB002',
    destinationType: 'ambulance',
    destinationName: 'MARS-02',
    dispatchedBy: 'Sarah Ncube',
    dispatchedAt: '2026-01-12T09:30:00Z',
    status: 'completed',
    notes: 'Weekly inventory replenishment'
  },
  {
    id: 'DISP003',
    dispatchType: 'ambulance',
    itemId: 'INV005',
    itemName: 'Defibrillator Pads',
    batchId: 'BATCH005',
    batchNumber: 'DEF-2024-001',
    quantity: 2,
    expiryDate: '2026-02-28',
    sourceLocation: 'Harare Central - Equipment Bay',
    destinationId: 'AMB003',
    destinationType: 'ambulance',
    destinationName: 'MARS-03',
    dispatchedBy: 'Sarah Ncube',
    dispatchedAt: '2026-01-14T10:00:00Z',
    status: 'completed',
    notes: 'Critical care equipment update'
  }
];

// Mock Ambulance Inventory
export const ambulanceInventories: AmbulanceInventory[] = [
  {
    ambulanceId: 'AMB001',
    items: [
      {
        itemId: 'INV002',
        itemName: 'Adrenaline 1mg/ml',
        category: 'medication',
        batches: [
          {
            batchId: 'BATCH002',
            batchNumber: 'ADR-2025-002',
            quantity: 10,
            expiryDate: '2026-08-15',
            status: 'valid',
            daysUntilExpiry: 211
          }
        ],
        totalQuantity: 10
      },
      {
        itemId: 'INV001',
        itemName: 'IV Cannula (18G)',
        category: 'medical',
        batches: [
          {
            batchId: 'BATCH003',
            batchNumber: 'IVC-2025-001',
            quantity: 15,
            expiryDate: '2027-06-30',
            status: 'valid',
            daysUntilExpiry: 530
          }
        ],
        totalQuantity: 15
      }
    ],
    lastUpdated: '2026-01-16T08:00:00Z'
  },
  {
    ambulanceId: 'AMB002',
    items: [
      {
        itemId: 'INV001',
        itemName: 'IV Cannula (18G)',
        category: 'medical',
        batches: [
          {
            batchId: 'BATCH003',
            batchNumber: 'IVC-2025-001',
            quantity: 20,
            expiryDate: '2027-06-30',
            status: 'valid',
            daysUntilExpiry: 530
          }
        ],
        totalQuantity: 20
      },
      {
        itemId: 'INV004',
        itemName: 'Sterile Gauze Pads',
        category: 'consumable',
        batches: [
          {
            batchId: 'BATCH006',
            batchNumber: 'GAU-2025-001',
            quantity: 50,
            expiryDate: '2028-12-31',
            status: 'valid',
            daysUntilExpiry: 1080
          }
        ],
        totalQuantity: 50
      }
    ],
    lastUpdated: '2026-01-16T08:00:00Z'
  },
  {
    ambulanceId: 'AMB003',
    items: [
      {
        itemId: 'INV005',
        itemName: 'Defibrillator Pads',
        category: 'medical',
        batches: [
          {
            batchId: 'BATCH005',
            batchNumber: 'DEF-2024-001',
            quantity: 2,
            expiryDate: '2026-02-28',
            status: 'expiring_soon',
            daysUntilExpiry: 43
          }
        ],
        totalQuantity: 2
      },
      {
        itemId: 'INV002',
        itemName: 'Adrenaline 1mg/ml',
        category: 'medication',
        batches: [
          {
            batchId: 'BATCH001',
            batchNumber: 'ADR-2024-001',
            quantity: 8,
            expiryDate: '2026-03-15',
            status: 'expiring_soon',
            daysUntilExpiry: 58
          }
        ],
        totalQuantity: 8
      }
    ],
    lastUpdated: '2026-01-16T08:00:00Z'
  }
];

// Mock Base Locations
export const baseLocations: BaseLocation[] = [
  {
    id: 'BASE001',
    name: 'Harare Central',
    code: 'HRC',
    type: 'central',
    address: '123 Samora Machel Avenue',
    city: 'Harare',
    region: 'Harare Province',
    phone: '+263 24 123 4567',
    email: 'harare.central@marsems.co.zw',
    manager: 'Dr. Sarah Ncube',
    capacity: 500,
    ambulanceCount: 8,
    staffCount: 45,
    status: 'active',
    coordinates: { lat: -17.8292, lng: 31.0522 },
    operatingHours: '24/7',
    createdAt: '2024-01-15T00:00:00Z'
  },
  {
    id: 'BASE002',
    name: 'Bulawayo Regional',
    code: 'BWR',
    type: 'regional',
    address: '456 Fife Street',
    city: 'Bulawayo',
    region: 'Bulawayo Province',
    phone: '+263 29 876 5432',
    email: 'bulawayo.regional@marsems.co.zw',
    manager: 'Dr. Tendai Moyo',
    capacity: 350,
    ambulanceCount: 6,
    staffCount: 32,
    status: 'active',
    coordinates: { lat: -20.1500, lng: 28.5833 },
    operatingHours: '24/7',
    createdAt: '2024-02-20T00:00:00Z'
  },
  {
    id: 'BASE003',
    name: 'Mutare Eastern',
    code: 'MTE',
    type: 'regional',
    address: '789 Herbert Chitepo Street',
    city: 'Mutare',
    region: 'Manicaland Province',
    phone: '+263 20 654 3210',
    email: 'mutare.eastern@marsems.co.zw',
    manager: 'Dr. Rudo Chikwanha',
    capacity: 250,
    ambulanceCount: 4,
    staffCount: 24,
    status: 'active',
    coordinates: { lat: -18.9750, lng: 32.6704 },
    operatingHours: '24/7',
    createdAt: '2024-03-10T00:00:00Z'
  },
  {
    id: 'BASE004',
    name: 'Chitungwiza Satellite',
    code: 'CTS',
    type: 'satellite',
    address: '321 Zengeza Road',
    city: 'Chitungwiza',
    region: 'Harare Province',
    phone: '+263 24 987 6543',
    email: 'chitungwiza.satellite@marsems.co.zw',
    manager: 'Nurse Mercy Ndlovu',
    capacity: 150,
    ambulanceCount: 3,
    staffCount: 18,
    status: 'active',
    coordinates: { lat: -18.0128, lng: 31.0789 },
    operatingHours: '06:00 - 22:00',
    createdAt: '2024-06-01T00:00:00Z'
  },
  {
    id: 'BASE005',
    name: 'Gweru Central',
    code: 'GWC',
    type: 'regional',
    address: '654 Main Street',
    city: 'Gweru',
    region: 'Midlands Province',
    phone: '+263 54 221 1234',
    email: 'gweru.central@marsems.co.zw',
    manager: 'Dr. James Sibanda',
    capacity: 200,
    ambulanceCount: 4,
    staffCount: 22,
    status: 'active',
    coordinates: { lat: -19.4500, lng: 29.8167 },
    operatingHours: '24/7',
    createdAt: '2024-04-15T00:00:00Z'
  }
];

// Event Coverage Interface
export interface Event {
  id: string;
  name: string;
  type: 'sports' | 'concert' | 'corporate' | 'public';
  date: string;
  time: string;
  location: string;
  expectedAttendance: number;
  assignedUnits: string[];
  assignedCrew: string[];
  status: 'scheduled' | 'active' | 'completed';
  riskLevel: 'low' | 'medium' | 'high';
  contactPerson: string;
  contactPhone: string;
}

// Mock Events for Event Coverage
export const events: Event[] = [
  {
    id: 'EVT-001',
    name: 'Harare International Marathon 2026',
    type: 'sports',
    date: '2026-01-20',
    time: '06:00 - 14:00',
    location: 'National Sports Stadium',
    expectedAttendance: 15000,
    assignedUnits: ['MARS-05', 'MARS-06'],
    assignedCrew: ['Dr. Tendai C.', 'EMT Sarah K.', 'Paramedic John N.', 'EMT Lisa M.'],
    status: 'scheduled',
    riskLevel: 'medium',
    contactPerson: 'Athletics Zimbabwe',
    contactPhone: '+263 24 123 456',
  },
  {
    id: 'EVT-002',
    name: 'HIFA Music Festival - Day 1',
    type: 'concert',
    date: '2026-01-18',
    time: '16:00 - 23:00',
    location: 'Harare Gardens',
    expectedAttendance: 25000,
    assignedUnits: ['MARS-07', 'MARS-08', 'MARS-09'],
    assignedCrew: ['Lead James S.', 'Paramedic Grace T.', 'EMT Michael D.', 'Dr. Peter M.', 'EMT Jane K.', 'Paramedic David C.'],
    status: 'active',
    riskLevel: 'high',
    contactPerson: 'HIFA Event Management',
    contactPhone: '+263 77 999 888',
  },
  {
    id: 'EVT-003',
    name: 'Corporate Health Fair',
    type: 'corporate',
    date: '2026-01-17',
    time: '09:00 - 17:00',
    location: 'Rainbow Towers Hotel',
    expectedAttendance: 500,
    assignedUnits: ['MARS-10'],
    assignedCrew: ['EMT Lisa M.', 'Paramedic John N.'],
    status: 'completed',
    riskLevel: 'low',
    contactPerson: 'Delta Beverages HR',
    contactPhone: '+263 77 555 444',
  },
  {
    id: 'EVT-004',
    name: 'Zimbabwe vs South Africa Cricket Match',
    type: 'sports',
    date: '2026-01-22',
    time: '09:00 - 18:00',
    location: 'Harare Sports Club',
    expectedAttendance: 8000,
    assignedUnits: ['MARS-04'],
    assignedCrew: ['Dr. Peter M.', 'EMT Michael D.'],
    status: 'scheduled',
    riskLevel: 'low',
    contactPerson: 'Zimbabwe Cricket',
    contactPhone: '+263 24 789 012',
  },
  {
    id: 'EVT-005',
    name: 'Zimbabwe Agricultural Show',
    type: 'public',
    date: '2026-01-25',
    time: '08:00 - 18:00',
    location: 'Harare Showgrounds',
    expectedAttendance: 30000,
    assignedUnits: ['MARS-01', 'MARS-02', 'MARS-03'],
    assignedCrew: ['Dr. Tendai C.', 'EMT Sarah K.', 'Paramedic John N.', 'EMT Lisa M.', 'Lead James S.', 'Paramedic Grace T.'],
    status: 'scheduled',
    riskLevel: 'high',
    contactPerson: 'Agricultural Show Society',
    contactPhone: '+263 24 456 789',
  },
];