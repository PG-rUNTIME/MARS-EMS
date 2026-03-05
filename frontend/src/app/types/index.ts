// Barrel export for all domain types
// Import from '@/app/types' instead of individual files

export * from './ambulance';
export * from './claimsSupervisor';
export * from './driverEvents';
export * from './tenantRelationships';

// Auth types re-exported from context for convenience
export type { UserRole, User } from '@/app/contexts/RoleContext';
