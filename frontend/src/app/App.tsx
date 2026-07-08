import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { RoleProvider, useRole } from '@/app/contexts/RoleContext';
import { AppStateProvider } from '@/app/contexts/AppStateContext';
import { LoginPage } from '@/app/components/auth/LoginPage';
import { AppShell } from '@/app/components/layout/AppShell';
import { ErrorBoundary } from '@/app/components/ErrorBoundary';
import { Toaster } from '@/app/components/ui/sonner';

// Lazy-loaded modules — reduces initial bundle size
const Dashboard = lazy(() => import('@/app/components/modules/Dashboard').then(m => ({ default: m.Dashboard })));
const InventoryHubDashboard = lazy(() => import('@/app/components/modules/InventoryHubDashboard').then(m => ({ default: m.InventoryHubDashboard })));
const Dispatch = lazy(() => import('@/app/components/modules/Dispatch').then(m => ({ default: m.Dispatch })));
const Warehouse = lazy(() => import('@/app/components/modules/Warehouse').then(m => ({ default: m.Warehouse })));
const InventoryDispatch = lazy(() => import('@/app/components/modules/InventoryDispatch').then(m => ({ default: m.InventoryDispatch })));
const InventoryReport = lazy(() => import('@/app/components/modules/InventoryReportEnhanced').then(m => ({ default: m.InventoryReportEnhanced })));
const AmbulanceInventory = lazy(() => import('@/app/components/modules/AmbulanceInventoryConnected').then(m => ({ default: m.AmbulanceInventoryConnected })));
const BaseInventory = lazy(() => import('@/app/components/modules/BaseInventory').then(m => ({ default: m.BaseInventory })));
const JumpBagInventory = lazy(() => import('@/app/components/modules/JumpBagInventory').then(m => ({ default: m.JumpBagInventory })));
const InventoryApprovals = lazy(() => import('@/app/components/modules/InventoryApprovals').then(m => ({ default: m.InventoryApprovals })));
const InventoryPurchaseRequests = lazy(() => import('@/app/components/modules/InventoryPurchaseRequests').then(m => ({ default: m.InventoryPurchaseRequests })));
const InventorySupervisorDecisions = lazy(() => import('@/app/components/modules/InventorySupervisorDecisions').then(m => ({ default: m.InventorySupervisorDecisions })));
const Claims = lazy(() => import('@/app/components/modules/Claims').then(m => ({ default: m.Claims })));
const ClaimsHub = lazy(() => import('@/app/components/modules/claims-processing/ClaimsHub').then(m => ({ default: m.ClaimsHub })));
const Documents = lazy(() => import('@/app/components/modules/Documents').then(m => ({ default: m.Documents })));
const Digitization = lazy(() => import('@/app/components/modules/Digitization').then(m => ({ default: m.Digitization })));
const AIInsights = lazy(() => import('@/app/components/modules/AIInsights').then(m => ({ default: m.AIInsights })));
const Users = lazy(() => import('@/app/components/modules/Users').then(m => ({ default: m.Users })));
const Settings = lazy(() => import('@/app/components/modules/Settings').then(m => ({ default: m.Settings })));
const AuditLogs = lazy(() => import('@/app/components/modules/AuditLogs').then(m => ({ default: m.AuditLogs })));
const DispatcherDashboard = lazy(() => import('@/app/components/modules/dispatcher/DispatcherDashboard').then(m => ({ default: m.DispatcherDashboard })));
const Incidents = lazy(() => import('@/app/components/modules/dispatcher/Incidents').then(m => ({ default: m.Incidents })));
const MapView = lazy(() => import('@/app/components/modules/dispatcher/MapView').then(m => ({ default: m.MapView })));
const DispatcherEvents = lazy(() => import('@/app/components/modules/dispatcher/Events').then(m => ({ default: m.Events })));
const TransferRequestsInbox = lazy(() => import('@/app/components/modules/dispatcher/TransferRequestsInbox').then(m => ({ default: m.TransferRequestsInbox })));
const CrewManagement = lazy(() => import('@/app/components/modules/admin/CrewManagement').then(m => ({ default: m.CrewManagement })));
const Bases = lazy(() => import('@/app/components/modules/admin/Bases').then(m => ({ default: m.Bases })));
const AmbulanceManagement = lazy(() => import('@/app/components/modules/admin/AmbulanceManagement').then(m => ({ default: m.AmbulanceManagement })));
const PlatformDashboard = lazy(() => import('@/app/components/modules/platform/PlatformDashboard').then(m => ({ default: m.PlatformDashboard })));
const Organizations = lazy(() => import('@/app/components/modules/platform/Organizations').then(m => ({ default: m.Organizations })));
const TenantRelationships = lazy(() => import('@/app/components/modules/platform/TenantRelationships').then(m => ({ default: m.TenantRelationships })));
const PlatformAuditLogs = lazy(() => import('@/app/components/modules/platform/PlatformAuditLogs').then(m => ({ default: m.PlatformAuditLogs })));
const PlatformBilling = lazy(() => import('@/app/components/modules/platform/PlatformBilling').then(m => ({ default: m.PlatformBilling })));
const PlatformSettings = lazy(() => import('@/app/components/modules/platform/PlatformSettings').then(m => ({ default: m.PlatformSettings })));
const DriverEventsList = lazy(() => import('@/app/components/modules/driver/EventsList').then(m => ({ default: m.EventsList })));
const DriverAssignedIncidents = lazy(() => import('@/app/components/modules/driver/AssignedIncidents').then(m => ({ default: m.AssignedIncidents })));

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center h-full min-h-[200px]">
      <div className="text-gray-500">Loading...</div>
    </div>
  );
}

function AccessDenied() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-600">You don&apos;t have permission to access this module.</p>
      </div>
    </div>
  );
}

function ProtectedRoute({ module, children }: { module: string; children: React.ReactNode }) {
  const { hasAccess } = useRole();
  if (!hasAccess(module)) return <AccessDenied />;
  return <>{children}</>;
}

function RoleHome() {
  const { currentUser } = useRole();
  if (!currentUser) return <Navigate to="/login" replace />;

  const homeRoutes: Record<string, string> = {
    platform_admin: '/platform-dashboard',
    admin: '/dashboard',
    inventory: '/warehouse',
    inventory_supervisor: '/inventory-approvals',
    claims: '/claims',
    claims_supervisor: '/claims',
    dispatcher: '/dispatch-dashboard',
    driver: '/assigned-incidents',
  };

  return <Navigate to={homeRoutes[currentUser.role] || '/dashboard'} replace />;
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoadingSession } = useRole();
  if (isLoadingSession) return <LoadingFallback />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated, isLoadingSession } = useRole();

  if (isLoadingSession) return <LoadingFallback />;

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/" element={<AuthGuard><AppShell /></AuthGuard>}>
        <Route index element={<RoleHome />} />

        {/* Shared dashboard */}
        <Route path="dashboard" element={
          <ProtectedRoute module="dashboard">
            <Suspense fallback={<LoadingFallback />}>
              <RoleDashboard />
            </Suspense>
          </ProtectedRoute>
        } />

        {/* Admin */}
        <Route path="settings" element={<ProtectedRoute module="settings"><Suspense fallback={<LoadingFallback />}><Settings /></Suspense></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute module="users"><Suspense fallback={<LoadingFallback />}><Users /></Suspense></ProtectedRoute>} />
        <Route path="audit" element={<ProtectedRoute module="audit"><Suspense fallback={<LoadingFallback />}><AuditLogs /></Suspense></ProtectedRoute>} />
        <Route path="crew-management" element={<ProtectedRoute module="crew-management"><Suspense fallback={<LoadingFallback />}><CrewManagement /></Suspense></ProtectedRoute>} />
        <Route path="bases" element={<ProtectedRoute module="bases"><Suspense fallback={<LoadingFallback />}><Bases /></Suspense></ProtectedRoute>} />
        <Route path="ambulance-management" element={<ProtectedRoute module="ambulance-management"><Suspense fallback={<LoadingFallback />}><AmbulanceManagement /></Suspense></ProtectedRoute>} />

        {/* Inventory */}
        <Route path="warehouse" element={<ProtectedRoute module="warehouse"><Suspense fallback={<LoadingFallback />}><Warehouse /></Suspense></ProtectedRoute>} />
        <Route path="inventory" element={<Navigate to="/warehouse" replace />} />
        <Route path="inventory-dispatch" element={<ProtectedRoute module="inventory-dispatch"><Suspense fallback={<LoadingFallback />}><InventoryDispatch /></Suspense></ProtectedRoute>} />
        <Route path="inventory-report" element={<ProtectedRoute module="inventory-report"><Suspense fallback={<LoadingFallback />}><InventoryReport /></Suspense></ProtectedRoute>} />
        <Route path="ambulance-inventory" element={<ProtectedRoute module="ambulance-inventory"><Suspense fallback={<LoadingFallback />}><AmbulanceInventory /></Suspense></ProtectedRoute>} />
        <Route path="base-inventory" element={<ProtectedRoute module="base-inventory"><Suspense fallback={<LoadingFallback />}><BaseInventory /></Suspense></ProtectedRoute>} />
        <Route path="jump-bag-inventory" element={<ProtectedRoute module="jump-bag-inventory"><Suspense fallback={<LoadingFallback />}><JumpBagInventory /></Suspense></ProtectedRoute>} />
        <Route path="inventory-approvals" element={<ProtectedRoute module="inventory-approvals"><Suspense fallback={<LoadingFallback />}><InventoryApprovals /></Suspense></ProtectedRoute>} />
        <Route path="inventory-supervisor-decisions" element={<ProtectedRoute module="inventory-supervisor-decisions"><Suspense fallback={<LoadingFallback />}><InventorySupervisorDecisions /></Suspense></ProtectedRoute>} />
        <Route path="inventory-purchase-requests" element={<ProtectedRoute module="inventory-purchase-requests"><Suspense fallback={<LoadingFallback />}><InventoryPurchaseRequests /></Suspense></ProtectedRoute>} />

        {/* Claims */}
        <Route path="claims" element={<ProtectedRoute module="claims"><Suspense fallback={<LoadingFallback />}><Claims /></Suspense></ProtectedRoute>} />
        <Route path="claims/list" element={<ProtectedRoute module="claims-list"><Suspense fallback={<LoadingFallback />}><ClaimsHub /></Suspense></ProtectedRoute>} />
        <Route path="claims/intake" element={<ProtectedRoute module="claims-intake"><Suspense fallback={<LoadingFallback />}><ClaimsHub /></Suspense></ProtectedRoute>} />
        <Route path="documents" element={<ProtectedRoute module="documents"><Suspense fallback={<LoadingFallback />}><Documents /></Suspense></ProtectedRoute>} />
        <Route path="digitization" element={<ProtectedRoute module="digitization"><Suspense fallback={<LoadingFallback />}><Digitization /></Suspense></ProtectedRoute>} />

        {/* AI Insights */}
        <Route path="insights" element={<ProtectedRoute module="insights"><Suspense fallback={<LoadingFallback />}><AIInsights /></Suspense></ProtectedRoute>} />

        {/* Dispatcher */}
        <Route path="dispatch-dashboard" element={<ProtectedRoute module="dispatch-dashboard"><Suspense fallback={<LoadingFallback />}><DispatcherDashboard /></Suspense></ProtectedRoute>} />
        <Route path="incidents" element={<ProtectedRoute module="incidents"><Suspense fallback={<LoadingFallback />}><Incidents /></Suspense></ProtectedRoute>} />
        <Route path="map-view" element={<ProtectedRoute module="map-view"><Suspense fallback={<LoadingFallback />}><MapView /></Suspense></ProtectedRoute>} />
        <Route path="events" element={<ProtectedRoute module="events"><Suspense fallback={<LoadingFallback />}><DispatcherEvents /></Suspense></ProtectedRoute>} />
        <Route path="transfer-requests" element={<ProtectedRoute module="transfer-requests"><Suspense fallback={<LoadingFallback />}><TransferRequestsInbox /></Suspense></ProtectedRoute>} />

        {/* Driver */}
        <Route path="assigned-incidents" element={<ProtectedRoute module="assigned-incidents"><Suspense fallback={<LoadingFallback />}><DriverAssignedIncidents /></Suspense></ProtectedRoute>} />
        <Route path="driver-events" element={<ProtectedRoute module="driver-events"><Suspense fallback={<LoadingFallback />}><DriverEventsList /></Suspense></ProtectedRoute>} />

        {/* Platform Admin */}
        <Route path="platform-dashboard" element={<ProtectedRoute module="platform-dashboard"><Suspense fallback={<LoadingFallback />}><PlatformDashboard /></Suspense></ProtectedRoute>} />
        <Route path="platform-organizations" element={<ProtectedRoute module="platform-organizations"><Suspense fallback={<LoadingFallback />}><Organizations /></Suspense></ProtectedRoute>} />
        <Route path="platform-relationships" element={<ProtectedRoute module="platform-relationships"><Suspense fallback={<LoadingFallback />}><TenantRelationships /></Suspense></ProtectedRoute>} />
        <Route path="platform-audit" element={<ProtectedRoute module="platform-audit"><Suspense fallback={<LoadingFallback />}><PlatformAuditLogs /></Suspense></ProtectedRoute>} />
        <Route path="platform-billing" element={<ProtectedRoute module="platform-billing"><Suspense fallback={<LoadingFallback />}><PlatformBilling /></Suspense></ProtectedRoute>} />
        <Route path="platform-settings" element={<ProtectedRoute module="platform-settings"><Suspense fallback={<LoadingFallback />}><PlatformSettings /></Suspense></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function RoleDashboard() {
  const { currentUser } = useRole();
  if (currentUser?.role === 'inventory' || currentUser?.role === 'inventory_supervisor') {
    return <InventoryHubDashboard />;
  }
  return <Dashboard />;
}

function App() {
  return (
    <BrowserRouter>
      <RoleProvider>
        <AppStateProvider>
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </AppStateProvider>
      </RoleProvider>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
