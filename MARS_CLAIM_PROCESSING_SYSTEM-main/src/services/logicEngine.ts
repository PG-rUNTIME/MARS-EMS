import { Member, Tariff } from '../types';

// Mock database of members
const MOCK_MEMBERS: Member[] = [
  {
    id: 'm1',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+263771234567',
    medicalAidName: 'Bonvie',
    medicalAidPackage: 'Gold',
    medicalAidNumber: 'BV12345',
    medicalAidSuffix: '00',
    status: 'Active'
  },
  {
    id: 'm2',
    firstName: 'Jane',
    lastName: 'Smith',
    phone: '+263777654321',
    medicalAidName: 'CIMAS',
    medicalAidPackage: 'Standard',
    medicalAidNumber: 'CM98765',
    medicalAidSuffix: '01',
    status: 'Inactive'
  }
];

export async function checkEligibility(medicalAidNumber: string, suffix: string, patientName: string): Promise<{ active: boolean; member?: Member }> {
  console.log(`[Health263 API] Verifying eligibility for: ${patientName} (${medicalAidNumber}-${suffix})`);
  
  // Simulate Health263 central system API delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // 1. Check against our specific mock database first
  const member = MOCK_MEMBERS.find(m => 
    m.medicalAidNumber.toLowerCase() === medicalAidNumber.toLowerCase() && 
    m.medicalAidSuffix === suffix
  );
  
  if (member) {
    return { active: member.status === 'Active', member };
  }
  
  // 2. Simulation Logic for testing failure states:
  // If medical aid number contains '000' or suffix is '99', simulate an INACTIVE member
  if (medicalAidNumber.includes('000') || suffix === '99') {
    return { active: false };
  }

  // 3. Auto-verify specific demo names for a smooth workflow
  // We only verify if the name is a known demo name AND the medical aid number isn't a "fail" pattern
  const demoNames = ['Alice', 'Diana', 'Charlie', 'Bob', 'Cuthbert'];
  const isDemoUser = demoNames.some(name => patientName.toLowerCase().includes(name.toLowerCase()));

  if (isDemoUser && medicalAidNumber.length > 3) {
     return { 
       active: true, 
       member: {
         id: `h263-${Math.random().toString(36).substr(2, 9)}`,
         firstName: patientName.split(' ')[0],
         lastName: patientName.split(' ').slice(1).join(' ') || 'Claimant',
         phone: '+263 77 ' + Math.floor(1000000 + Math.random() * 9000000),
         medicalAidName: 'Health263 Verified Provider',
         medicalAidPackage: 'Standard Benefit',
         medicalAidNumber,
         medicalAidSuffix: suffix,
         status: 'Active'
       }
     };
  }
  
  // 4. Default to false for unknown members to simulate real-world security
  return { active: false };
}

const MOCK_TARIFFS: Tariff[] = [
  { code: 'H33', description: 'Emergency Transport', baseRate: 150, perKmRate: 2.5 },
  { code: 'H34', description: 'Non-Emergency Transport', baseRate: 80, perKmRate: 1.5 },
  { code: 'H35', description: 'Advanced Life Support', baseRate: 300, perKmRate: 5.0 },
  { code: 'J45.909', description: 'Asthma, unspecified', baseRate: 100, perKmRate: 2.0 },
  { code: 'V43.5', description: 'Car occupant injured in collision', baseRate: 200, perKmRate: 3.0 },
  { code: 'T20.20', description: 'Burn of second degree of head', baseRate: 150, perKmRate: 2.5 },
  { code: 'E11.65', description: 'Type 2 diabetes with hyperglycemia', baseRate: 120, perKmRate: 2.0 },
  { code: 'I21.9', description: 'Acute myocardial infarction', baseRate: 350, perKmRate: 6.0 },
  { code: 'R07.9', description: 'Chest pain, unspecified', baseRate: 100, perKmRate: 2.0 },
  { code: 'S82.0', description: 'Fracture of patella', baseRate: 180, perKmRate: 3.0 },
  { code: 'W19.XXXA', description: 'Unspecified fall, initial encounter', baseRate: 90, perKmRate: 1.5 }
];

export async function getTariff(code: string): Promise<Tariff | undefined> {
  return MOCK_TARIFFS.find(t => t.code.toUpperCase() === code.toUpperCase());
}

export function calculateClaimAmount(tariff: Tariff, distanceKm: number): number {
  const BASE_RATE = 30;
  const PER_KM_RATE = 5;
  return BASE_RATE + (distanceKm * PER_KM_RATE);
}

export function calculateMultiTariffAmount(tariffs: Tariff[], distanceKm: number): number {
  if (tariffs.length === 0) return 0;
  
  const BASE_RATE = 30;
  const PER_KM_RATE = 5;
  // Based on the requirement, we use a fixed base rate + per km rate
  // but we still require at least one tariff to be present.
  return BASE_RATE + (distanceKm * PER_KM_RATE);
}
