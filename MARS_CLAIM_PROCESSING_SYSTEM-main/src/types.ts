export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  medicalAidName: string;
  medicalAidPackage: string;
  medicalAidNumber: string;
  medicalAidSuffix: string;
  status: 'Active' | 'Inactive';
}

export interface AuditLog {
  action: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  userName: string;
  changes?: {
    field: string;
    oldValue: any;
    newValue: any;
  }[];
}

export interface Claim {
  id: string;
  claimNumber: string;
  callSheetNumber: string;
  incidentId?: string;
  location?: string;
  callerInfo?: string;
  procedures?: string[];
  medications?: string[];
  equipmentUsed?: string[];
  memberId?: string;
  medicalAidNumber: string;
  medicalAidSuffix: string;
  patientName: string;
  treatmentDate: string;
  diagnosticCodes: string[];
  distanceKm: number;
  totalAmount: number;
  status: 'Pending' | 'Verified' | 'Rejected' | 'Settled' | 'Reversed' | 'Cancelled' | 'Submitted';
  patientNumber?: number;
  createdAt: string;
  updatedAt: string;
  claimsOfficerId: string;
  claimsOfficerEmail?: string;
  claimsOfficerName?: string;
  signature?: string; // Base64 signature image
  digitalStamp?: {
    claimNumber: string;
    stampedAt: string;
    stampedBy: string;
    hash: string;
  };
  history?: AuditLog[];
}

export interface Tariff {
  code: string;
  description: string;
  baseRate: number;
  perKmRate: number;
}

export interface Attachment {
  id: string;
  claimId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  uploadedAt: string;
}

export interface InternalNotification {
  id: string;
  callSheetNumber: string;
  incidentId: string;
  patientName: string;
  timestamp: string;
  sourceModule: 'Dispatch' | 'Inventory' | 'Ambulance';
  status: 'new' | 'read' | 'processed';
}

export interface ClaimsOfficer {
  id: string;
  email: string;
  displayName?: string;
  role: string;
  createdAt?: string;
}

export interface DispatcherContext {
  ticketId?: string;
  tenantId?: string;
  latestEventType?: string;
  outcome?: string | null;
  events?: { eventId: string; eventType: string; ticketId: string; processedAt: string }[];
  ticket?: Record<string, unknown>;
  patients?: Record<string, unknown>[];
  closure?: Record<string, unknown>;
  service?: Record<string, unknown>;
  billables?: Record<string, unknown>;
  documents?: Record<string, unknown>[];
  rawPayload?: Record<string, unknown>;
}

export interface ClaimWithDispatcher extends Claim {
  dispatcher?: DispatcherContext;
}

export interface Nh263SubmitResult {
  member: Record<string, unknown>;
  claim: Record<string, unknown>;
  submittedPayload: Record<string, unknown>;
}
