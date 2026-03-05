// Types for tenant relationships and incident transfers

export type RelationshipStatus = 'pending' | 'active' | 'suspended' | 'terminated';
export type TransferRequestStatus = 'pending' | 'accepted' | 'declined' | 'expired';
export type IncidentPriority = 'critical' | 'high' | 'medium' | 'low';
export type TenantAvailability = 'available' | 'limited' | 'unavailable';

export interface GeographicConstraint {
  maxDistanceKm: number;
  allowedRegions: string[];
}

export interface RelationshipScope {
  incidentTransferAllowed: boolean;
  allowedPriorities: IncidentPriority[];
  geographicConstraints: GeographicConstraint;
  maxTransfersPerDay?: number;
}

export interface TenantRelationship {
  id: string;
  initiatorTenantId: string;
  initiatorTenantName: string;
  recipientTenantId: string;
  recipientTenantName: string;
  status: RelationshipStatus;
  scope: RelationshipScope;
  createdAt: string;
  activatedAt?: string;
  suspendedAt?: string;
  terminatedAt?: string;
  createdBy: string;
  notes?: string;
}

export interface TransferRequestPayload {
  incidentId: string;
  incidentType: string;
  priority: IncidentPriority;
  location: {
    address: string;
    coordinates: { lat: number; lng: number };
  };
  timeCreated: string;
  patientSummary: string; // Non-PII summary
  estimatedResponseTime?: string;
}

export interface IncidentTransferRequest {
  id: string;
  originTenantId: string;
  originTenantName: string;
  receivingTenantId: string;
  receivingTenantName: string;
  payload: TransferRequestPayload;
  status: TransferRequestStatus;
  requestedAt: string;
  requestedBy: string;
  requestedByName: string;
  respondedAt?: string;
  respondedBy?: string;
  respondedByName?: string;
  declineReason?: string;
  expiresAt: string;
}

export interface TransferAuditLog {
  id: string;
  action: 
    | 'relationship_created'
    | 'relationship_accepted'
    | 'relationship_declined'
    | 'relationship_suspended'
    | 'relationship_activated'
    | 'relationship_terminated'
    | 'transfer_requested'
    | 'transfer_accepted'
    | 'transfer_declined'
    | 'incident_ownership_transferred'
    | 'incident_completed_by_receiving_tenant';
  tenantId: string;
  tenantName: string;
  userId: string;
  userName: string;
  timestamp: string;
  details: Record<string, unknown>;
  relatedTenantId?: string;
  relatedTenantName?: string;
  incidentId?: string;
  transferRequestId?: string;
  relationshipId?: string;
}

export interface TransferNotification {
  id: string;
  tenantId: string;
  userId?: string; // If user-specific
  type: 
    | 'relationship_request_received'
    | 'relationship_accepted'
    | 'relationship_declined'
    | 'transfer_request_received'
    | 'transfer_accepted'
    | 'transfer_declined'
    | 'transferred_incident_completed';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'success' | 'error';
  createdAt: string;
  read: boolean;
  metadata: Record<string, unknown>;
}

export interface TenantAvailabilityStatus {
  tenantId: string;
  tenantName: string;
  availability: TenantAvailability;
  availableUnits: number;
  totalUnits: number;
  averageResponseTime: string;
  lastUpdated: string;
}
