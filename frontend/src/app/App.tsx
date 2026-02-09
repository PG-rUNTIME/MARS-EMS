import { useState, useEffect } from 'react';
import { RoleProvider, useRole } from '@/app/contexts/RoleContext';
import { LoginPage } from '@/app/components/auth/LoginPage';
import { Header } from '@/app/components/layout/Header';
import { Sidebar, type Module } from '@/app/components/layout/Sidebar';
import { Dashboard } from '@/app/components/modules/Dashboard';
import { Dispatch } from '@/app/components/modules/Dispatch';
import { Inventory } from '@/app/components/modules/Inventory';
import { InventoryDashboard } from '@/app/components/modules/InventoryDashboard';
import { InventoryDispatch } from '@/app/components/modules/InventoryDispatch';
import { InventoryReport } from '@/app/components/modules/InventoryReport';
import { AmbulanceInventory } from '@/app/components/modules/AmbulanceInventory';
import { Claims } from '@/app/components/modules/Claims';
import { Documents } from '@/app/components/modules/Documents';
import { Digitization } from '@/app/components/modules/Digitization';
import { Users } from '@/app/components/modules/Users';
import { Settings } from '@/app/components/modules/Settings';
import { AuditLogs } from '@/app/components/modules/AuditLogs';
import { DispatcherDashboard } from '@/app/components/modules/dispatcher/DispatcherDashboard';
import { Incidents } from '@/app/components/modules/dispatcher/Incidents';
import { MapView } from '@/app/components/modules/dispatcher/MapView';
import { Events } from '@/app/components/modules/dispatcher/Events';
import { CrewManagement } from '@/app/components/modules/admin/CrewManagement';
import { Bases } from '@/app/components/modules/admin/Bases';
import { AmbulanceManagement } from '@/app/components/modules/admin/AmbulanceManagement';
import { PlatformDashboard } from '@/app/components/modules/platform/PlatformDashboard';
import { Organizations } from '@/app/components/modules/platform/Organizations';
import { TenantRelationships } from '@/app/components/modules/platform/TenantRelationships';
import { PlatformAuditLogs } from '@/app/components/modules/platform/PlatformAuditLogs';
import { PlatformBilling } from '@/app/components/modules/platform/PlatformBilling';
import { PlatformSettings } from '@/app/components/modules/platform/PlatformSettings';
import { TransferRequestsInbox } from '@/app/components/modules/dispatcher/TransferRequestsInbox';
import { EventsList } from '@/app/components/modules/driver/EventsList';
import type { Document } from '@/app/utils/mockData';

function AppContent() {
  const [activeModule, setActiveModule] = useState<Module>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reportConfig, setReportConfig] = useState<{ type: string; period: string } | null>(null);
  const [uploadedDocuments, setUploadedDocuments] = useState<Document[]>([]);
  const { hasAccess, currentUser, isAuthenticated, login } = useRole();

  // Reset to first accessible module when role changes
  useEffect(() => {
    if (!hasAccess(activeModule)) {
      // Find first accessible module
      if (currentUser.role === 'platform-admin') {
        setActiveModule('platform-dashboard');
      } else if (currentUser.role === 'admin') {
        setActiveModule('dashboard');
      } else if (currentUser.role === 'inventory') {
        setActiveModule('dashboard');
      } else if (currentUser.role === 'claims') {
        setActiveModule('claims');
      } else if (currentUser.role === 'claims-supervisor') {
        setActiveModule('dashboard');
      } else if (currentUser.role === 'dispatcher') {
        setActiveModule('dispatch-dashboard');
      } else if (currentUser.role === 'driver') {
        setActiveModule('dashboard'); // Driver only has dashboard access
      }
    }
  }, [currentUser.role, activeModule, hasAccess]);

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  const handleModuleChange = (module: Module) => {
    if (hasAccess(module)) {
      setActiveModule(module);
    }
  };

  const handleDocumentUploaded = (document: Document) => {
    setUploadedDocuments(prev => [document, ...prev]);
  };

  const renderModule = () => {
    // Check access before rendering
    if (!hasAccess(activeModule)) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
            <p className="text-gray-600">You don't have permission to access this module.</p>
          </div>
        </div>
      );
    }

    switch (activeModule) {
      case 'dashboard':
        // Show role-specific dashboard
        if (currentUser.role === 'inventory') {
          return <InventoryDashboard />;
        }
        return <Dashboard />;
      case 'dispatch':
        return <Dispatch />;
      case 'inventory':
        return <Inventory onGenerateReport={(type: string, period: string) => {
          setReportConfig({ type, period });
          setActiveModule('inventory-report');
        }} />;
      case 'inventory-dispatch':
        return <InventoryDispatch />;
      case 'inventory-report':
        return <InventoryReport 
          onBack={() => setActiveModule('inventory')}
          reportType={reportConfig?.type}
          reportPeriod={reportConfig?.period}
        />;
      case 'ambulance-inventory':
        return <AmbulanceInventory />;
      case 'claims':
        return <Claims />;
      case 'documents':
        return <Documents uploadedDocuments={uploadedDocuments} />;
      case 'digitization':
        return <Digitization onDocumentUploaded={handleDocumentUploaded} />;
      case 'users':
        return <Users />;
      case 'audit':
        return <AuditLogs />;
      case 'settings':
        return <Settings />;
      case 'dispatch-dashboard':
        return <DispatcherDashboard onNavigate={handleModuleChange} />;
      case 'incidents':
        return <Incidents />;
      case 'map-view':
        return <MapView />;
      case 'events':
        // Show role-specific events view
        if (currentUser.role === 'driver') {
          return <EventsList />;
        }
        return <Events />;
      case 'crew-management':
        return <CrewManagement />;
      case 'bases':
        return <Bases />;
      case 'ambulance-management':
        return <AmbulanceManagement />;
      case 'platform-dashboard':
        return <PlatformDashboard />;
      case 'platform-organizations':
        return <Organizations />;
      case 'platform-relationships':
        return <TenantRelationships />;
      case 'platform-audit':
        return <PlatformAuditLogs />;
      case 'platform-billing':
        return <PlatformBilling />;
      case 'platform-settings':
        return <PlatformSettings />;
      case 'transfer-requests':
        return <TransferRequestsInbox />;
      default:
        // Default also shows role-specific dashboard
        if (currentUser.role === 'inventory') {
          return <InventoryDashboard />;
        }
        return <Dashboard />;
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeModule={activeModule}
          onModuleChange={handleModuleChange}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        
        <main className="flex-1 overflow-auto">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <RoleProvider>
      <AppContent />
    </RoleProvider>
  );
}

export default App;