import { createContext, useContext, useState, ReactNode } from 'react';

export type UserRole = 'platform-admin' | 'admin' | 'inventory' | 'claims' | 'claims-supervisor' | 'dispatcher' | 'driver';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  tenantId?: string; // For tenant-level users
  tenantName?: string; // For display purposes
}

interface RoleContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  hasAccess: (module: string) => boolean;
  isAuthenticated: boolean;
  login: (role: UserRole) => void;
  logout: () => void;
}

// Permission matrix - defines which roles can access which modules
const PERMISSIONS: Record<UserRole, string[]> = {
  'platform-admin': [
    'platform-dashboard',
    'platform-organizations',
    'platform-relationships',
    'platform-analytics',
    'platform-settings',
    'platform-audit',
    'platform-billing',
  ],
  admin: [
    'dashboard',
    'settings',
    'users',
    'audit',
    'crew-management',
    'bases',
    'ambulance-management',
  ],
  inventory: [
    'dashboard',
    'inventory',
    'inventory-dispatch',
    'inventory-report',
    'ambulance-inventory',
  ],
  claims: [
    'dashboard',
    'claims',
    'documents',
    'digitization',
  ],
  'claims-supervisor': [
    'dashboard',
    'claims',
    'claims-oversight',
    'claims-analytics',
    'audit',
  ],
  dispatcher: [
    'dispatch-dashboard',
    'incidents',
    'map-view',
    'events',
    'membership-verify',
    'handover',
    'transfer-requests',
  ],
  driver: [
    'dashboard',
    'assigned-incidents',
    'patient-care-report',
    'inventory-usage',
    'events',
    'event-incidents',
  ],
};

export const defaultUsers: Record<UserRole, User> = {
  'platform-admin': {
    id: 'platform-admin-001',
    name: 'Marcus Chen',
    email: 'marcus.chen@emsplatform.io',
    role: 'platform-admin',
  },
  admin: {
    id: 'admin-001',
    name: 'Sarah Moyo',
    email: 'sarah.moyo@mars.co.zw',
    role: 'admin',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
  },
  inventory: {
    id: 'inv-001',
    name: 'John Ncube',
    email: 'john.ncube@mars.co.zw',
    role: 'inventory',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
  },
  claims: {
    id: 'claims-001',
    name: 'Grace Mutasa',
    email: 'grace.mutasa@mars.co.zw',
    role: 'claims',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
  },
  'claims-supervisor': {
    id: 'claims-supervisor-001',
    name: 'Alice Moyo',
    email: 'alice.moyo@mars.co.zw',
    role: 'claims-supervisor',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
  },
  dispatcher: {
    id: 'disp-001',
    name: 'Michael Banda',
    email: 'michael.banda@mars.co.zw',
    role: 'dispatcher',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
  },
  driver: {
    id: 'driver-001',
    name: 'David Mutasa',
    email: 'david.mutasa@mars.co.zw',
    role: 'driver',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
  },
};

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User>(defaultUsers.admin);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  const hasAccess = (module: string): boolean => {
    return PERMISSIONS[currentUser.role]?.includes(module) || false;
  };

  const login = (role: UserRole) => {
    setCurrentUser(defaultUsers[role]);
    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(defaultUsers.admin);
  };

  return (
    <RoleContext.Provider value={{ currentUser, setCurrentUser, hasAccess, isAuthenticated, login, logout }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
}

export { PERMISSIONS };
