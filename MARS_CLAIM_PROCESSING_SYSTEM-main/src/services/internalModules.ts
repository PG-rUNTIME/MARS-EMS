/**
 * Mock service to simulate pulling data from internal modules
 * based on the architecture diagram.
 */

export interface InternalModuleData {
  incidentId: string;
  callSheetNumber: string;
  location: string;
  callerInfo: string;
  patientName: string;
  treatmentDate: string;
  procedures: string[];
  medications: string[];
  equipmentUsed: string[];
  distanceKm: number;
  diagnosticCodes: string[];
}

const mockData: Record<string, InternalModuleData> = {
  "INC-2024-001": {
    incidentId: "INC-2024-001",
    callSheetNumber: "CS-8821",
    location: "123 Medical Drive, Harare",
    callerInfo: "John Doe (Relative)",
    patientName: "Sarah Smith",
    treatmentDate: new Date().toISOString().split('T')[0],
    procedures: ["IV Access", "Oxygen Administration", "ECG Monitoring"],
    medications: ["Aspirin 300mg", "Morphine 5mg"],
    equipmentUsed: ["Stretcher", "Defibrillator", "Oxygen Mask"],
    distanceKm: 12.5,
    diagnosticCodes: ["I21.9", "R07.9"]
  },
  "INC-2024-002": {
    incidentId: "INC-2024-002",
    callSheetNumber: "CS-9932",
    location: "Samora Machel Ave, Central",
    callerInfo: "Bystander",
    patientName: "Robert Brown",
    treatmentDate: new Date().toISOString().split('T')[0],
    procedures: ["Wound Dressing", "Splinting"],
    medications: ["Paracetamol 1g"],
    equipmentUsed: ["Bandages", "Splint Kit"],
    distanceKm: 5.2,
    diagnosticCodes: ["S82.0", "W19.XXXA"]
  },
  "INC-2024-101": {
    incidentId: "INC-2024-101",
    callSheetNumber: "CS-1021",
    location: "45 North Way, Highlands",
    callerInfo: "Security Guard",
    patientName: "Alice Johnson",
    treatmentDate: new Date().toISOString().split('T')[0],
    procedures: ["Nebulization", "Vitals Check"],
    medications: ["Salbutamol 5mg"],
    equipmentUsed: ["Nebulizer", "Pulse Oximeter"],
    distanceKm: 8.4,
    diagnosticCodes: ["J45.909"]
  },
  "INC-2024-102": {
    incidentId: "INC-2024-102",
    callSheetNumber: "CS-1022",
    location: "Borrowdale Road, Harare",
    callerInfo: "Police Officer",
    patientName: "Bob Wilson",
    treatmentDate: new Date().toISOString().split('T')[0],
    procedures: ["C-Spine Immobilization", "Extrication"],
    medications: ["Fentanyl 50mcg"],
    equipmentUsed: ["Spinal Board", "Cervical Collar"],
    distanceKm: 15.0,
    diagnosticCodes: ["V43.5"]
  },
  "INC-2024-103": {
    incidentId: "INC-2024-103",
    callSheetNumber: "CS-1023",
    location: "Industrial Area, Southerton",
    callerInfo: "Foreman",
    patientName: "Charlie Davis",
    treatmentDate: new Date().toISOString().split('T')[0],
    procedures: ["Burn Dressing", "Cooling"],
    medications: ["Silver Sulfadiazine"],
    equipmentUsed: ["Burn Sheet", "Saline"],
    distanceKm: 22.1,
    diagnosticCodes: ["T20.20"]
  },
  "INC-2024-104": {
    incidentId: "INC-2024-104",
    callSheetNumber: "CS-1024",
    location: "Avondale Shopping Centre",
    callerInfo: "Shop Manager",
    patientName: "Diana Prince",
    treatmentDate: new Date().toISOString().split('T')[0],
    procedures: ["Glucose Monitoring", "IV Dextrose"],
    medications: ["D50W"],
    equipmentUsed: ["Glucometer", "IV Kit"],
    distanceKm: 3.8,
    diagnosticCodes: ["E11.65"]
  }
};

export async function pullInternalData(id: string): Promise<InternalModuleData | null> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  // Try to find by Incident ID or Call Sheet Number
  const result = Object.values(mockData).find(
    d => d.incidentId === id || d.callSheetNumber === id
  );
  
  return result || null;
}
