// Type definitions for Ambulance Driver Event Coverage Operations

export type EventStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

export type EventIncidentPriority = 'critical' | 'high' | 'medium' | 'low';

export type EventIncidentType = 
  | 'medical-emergency'
  | 'trauma'
  | 'cardiac-arrest'
  | 'breathing-difficulty'
  | 'minor-injury'
  | 'heat-exhaustion'
  | 'dehydration'
  | 'allergic-reaction'
  | 'crowd-crush'
  | 'fall'
  | 'other';

export type EventIncidentStatus = 
  | 'reported'
  | 'confirmed'
  | 'en-route'
  | 'on-scene'
  | 'patient-loaded'
  | 'transporting'
  | 'at-hospital'
  | 'completed'
  | 'cancelled';

export interface CrewMember {
  id: string;
  name: string;
  role: 'paramedic' | 'emt' | 'driver' | 'nurse';
  phone?: string;
}

export interface AssignedAmbulance {
  ambulanceId: string;
  callSign: string;
  type: 'als' | 'bls' | 'critical-care' | 'rescue';
  crew: CrewMember[];
}

export interface DriverEvent {
  id: string;
  eventName: string;
  eventType: string;
  location: string;
  address: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  status: EventStatus;
  description: string;
  expectedAttendees: number;
  
  // Assignment
  assignedAmbulances: AssignedAmbulance[];
  assignedBy: string;
  assignedAt: string;
  
  // Resources
  medicalTentLocation?: string;
  commandPostLocation?: string;
  
  // Contact
  eventCoordinator?: {
    name: string;
    phone: string;
  };
  
  // Statistics (for active/completed events)
  incidentCount?: number;
  activeIncidents?: number;
  completedIncidents?: number;
}

export interface EventIncident {
  id: string;
  eventId: string;
  eventName: string;
  
  // Incident Details
  type: EventIncidentType;
  priority: EventIncidentPriority;
  status: EventIncidentStatus;
  description: string;
  locationWithinEvent: string; // e.g., "Section A, Row 12" or "Near main stage"
  
  // Timing
  occurredAt: string; // ISO timestamp
  reportedAt: string; // ISO timestamp
  completedAt?: string;
  
  // Assignment
  reportedBy: {
    id: string;
    name: string;
    role: 'driver' | 'dispatcher';
  };
  ambulanceId: string;
  ambulanceCallSign: string;
  driverId: string;
  
  // Patient (optional at creation, filled during care)
  patientName?: string;
  patientAge?: number;
  patientGender?: 'male' | 'female' | 'other';
  
  // Dispatch
  confirmedByDispatch: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
  
  // Care
  pcrCompleted: boolean;
  pcrId?: string;
  
  // Transport
  transportRequired: boolean;
  destinationHospital?: string;
  
  // Audit
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventIncidentRequest {
  eventId: string;
  type: EventIncidentType;
  priority: EventIncidentPriority;
  description: string;
  locationWithinEvent: string;
  transportRequired: boolean;
}

export interface EventIncidentTimelineEvent {
  id: string;
  action: string;
  description: string;
  performedBy: string;
  performedByRole: string;
  timestamp: string;
}

export interface EventAuditLog {
  id: string;
  eventId: string;
  action: 'event_assigned' | 'incident_created' | 'incident_updated' | 'incident_completed' | 'pcr_submitted';
  userId: string;
  userName: string;
  userRole: string;
  ambulanceId?: string;
  incidentId?: string;
  timestamp: string;
  details: Record<string, unknown>;
}

export interface EventStatistics {
  totalIncidents: number;
  byType: Record<EventIncidentType, number>;
  byPriority: Record<EventIncidentPriority, number>;
  byStatus: Record<EventIncidentStatus, number>;
  avgResponseTime?: number; // minutes
  pcrCompletionRate: number; // percentage
}
