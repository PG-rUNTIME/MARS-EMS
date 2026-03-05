// Types for Claims Supervisor oversight and management

export type ClaimStatus = 'new' | 'in-progress' | 'submitted' | 'pending' | 'paid' | 'disputed' | 'rejected';
export type AgingBucket = '0-3-days' | '4-7-days' | '8-14-days' | '15-plus-days';
export type SLAStatus = 'compliant' | 'at-risk' | 'breached';

export interface Claim {
  id: string;
  patientName: string;
  incidentId: string;
  medicalAidProvider: string;
  membershipNumber: string;
  claimAmount: number;
  status: ClaimStatus;
  assignedOfficer: string;
  assignedOfficerId: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  paidAt?: string;
  notes?: string;
  timeInSystem: number; // hours
  timeInCurrentStatus: number; // hours
  slaStatus: SLAStatus;
  slaDueDate: string;
  reassignmentHistory: ClaimReassignment[];
  timeline: ClaimTimelineEvent[];
}

export interface ClaimReassignment {
  id: string;
  claimId: string;
  fromOfficer: string;
  fromOfficerId: string;
  toOfficer: string;
  toOfficerId: string;
  reassignedBy: string;
  reassignedById: string;
  reason: string;
  timestamp: string;
}

export interface ClaimTimelineEvent {
  id: string;
  claimId: string;
  action: string;
  description: string;
  performedBy: string;
  performedById: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface ClaimsOfficer {
  id: string;
  name: string;
  email: string;
  activeClaims: number;
  completedClaims: number;
  averageProcessingTime: number; // hours
  slaComplianceRate: number; // percentage
  workloadStatus: 'available' | 'normal' | 'high' | 'overloaded';
}

export interface ClaimsOversightStats {
  totalClaims: number;
  byStatus: Record<ClaimStatus, number>;
  byAgingBucket: Record<AgingBucket, number>;
  slaCompliant: number;
  slaAtRisk: number;
  slaBreached: number;
  averageProcessingTime: number;
  totalClaimValue: number;
}

export interface WorkloadDistribution {
  officerId: string;
  officerName: string;
  claims: {
    new: number;
    inProgress: number;
    submitted: number;
    pending: number;
    total: number;
  };
  workloadPercentage: number;
}

export interface ClaimAlert {
  id: string;
  type: 'sla-breach' | 'aging-claim' | 'unassigned' | 'overloaded-officer';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  claimId?: string;
  officerId?: string;
  createdAt: string;
  acknowledged: boolean;
}

export interface SupervisorAuditLog {
  id: string;
  action: 
    | 'claim_reassigned'
    | 'claim_viewed'
    | 'sla_override'
    | 'bulk_reassignment'
    | 'alert_acknowledged';
  supervisorId: string;
  supervisorName: string;
  claimId?: string;
  officerId?: string;
  timestamp: string;
  details: Record<string, unknown>;
}
