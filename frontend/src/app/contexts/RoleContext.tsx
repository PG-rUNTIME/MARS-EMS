import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { login as authLogin, logout as authLogout, getStoredSession } from '@/app/services/auth';

// Role names match the DB enum exactly (underscore, not hyphen)
export type UserRole = 'platform_admin' | 'admin' | 'inventory' | 'claims' | 'claims_supervisor' | 'dispatcher' | 'driver';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  tenantId?: string;
  tenantName?: string;
}

interface RoleContextType {
  currentUser: User | null;
  hasAccess: (module: string) => boolean;
  isAuthenticated: boolean;
  isLoadingSession: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

// Permission matrix - defines which roles can access which modules
export const PERMISSIONS: Record<UserRole, string[]> = {
  platform_admin: [
    'platform-dashboard',
    'platform-organizations',
    'platform-relationships',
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
    'claims',
    'documents',
    'digitization',
  ],
  claims_supervisor: [
    'claims',
    'audit',
  ],
  dispatcher: [
    'dispatch-dashboard',
    'incidents',
    'map-view',
    'events',
    'transfer-requests',
  ],
  driver: [
    'assigned-incidents',
    'patient-care-report',
    'inventory-usage',
    'driver-events',
    'event-incidents',
  ],
};

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  // Restore session from localStorage on mount (B3: session persistence)
  useEffect(() => {
    const session = getStoredSession();
    if (session) {
      setCurrentUser(session.user);
      setIsAuthenticated(true);
    }
    setIsLoadingSession(false);
  }, []);

  const hasAccess = (module: string): boolean => {
    if (!currentUser) return false;
    return PERMISSIONS[currentUser.role]?.includes(module) || false;
  };

  const login = async (email: string, password: string): Promise<void> => {
    const { user } = await authLogin({ email, password });
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  const logout = async (): Promise<void> => {
    await authLogout();
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  return (
    <RoleContext.Provider value={{ currentUser, hasAccess, isAuthenticated, isLoadingSession, login, logout }}>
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
