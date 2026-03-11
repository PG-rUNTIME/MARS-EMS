import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FileText,
  Upload,
  Users,
  Settings,
  Map,
  Calendar,
  UserPlus,
  Building2,
  Truck,
  Building,
  CreditCard,
  LogOut,
  X,
  FolderOpen,
  ScanLine,
  ScrollText,
  AlertCircle,
  Globe,
  Shield,
  FileCheck,
  Radio,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import { cn } from '@/app/components/ui/utils';
import { Button } from '@/app/components/ui/button';
import { useRole } from '@/app/contexts/RoleContext';

export type Module = string; // kept for backward compat

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  requiredModule: string;
}

const navigationItems: NavItem[] = [
  // Admin
  { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" />, requiredModule: 'dashboard' },
  { path: '/crew-management', label: 'Crew Management', icon: <Users className="h-5 w-5" />, requiredModule: 'crew-management' },
  { path: '/ambulance-management', label: 'Ambulance Management', icon: <Truck className="h-5 w-5" />, requiredModule: 'ambulance-management' },
  { path: '/bases', label: 'Bases', icon: <Building2 className="h-5 w-5" />, requiredModule: 'bases' },
  { path: '/users', label: 'System Users', icon: <UserPlus className="h-5 w-5" />, requiredModule: 'users' },
  { path: '/audit', label: 'Audit Logs', icon: <ScrollText className="h-5 w-5" />, requiredModule: 'audit' },
  { path: '/settings', label: 'Settings', icon: <Settings className="h-5 w-5" />, requiredModule: 'settings' },
  // Inventory
  { path: '/inventory', label: 'Inventory', icon: <Package className="h-5 w-5" />, requiredModule: 'inventory' },
  { path: '/inventory-dispatch', label: 'Inventory Dispatch', icon: <Truck className="h-5 w-5" />, requiredModule: 'inventory-dispatch' },
  { path: '/ambulance-inventory', label: 'Ambulance Inventory', icon: <Truck className="h-5 w-5" />, requiredModule: 'ambulance-inventory' },
  { path: '/inventory-report', label: 'Inventory Report', icon: <FileText className="h-5 w-5" />, requiredModule: 'inventory-report' },
  // Claims
  { path: '/claims', label: 'Claims', icon: <CreditCard className="h-5 w-5" />, requiredModule: 'claims' },
  { path: '/documents', label: 'Documents', icon: <FolderOpen className="h-5 w-5" />, requiredModule: 'documents' },
  { path: '/digitization', label: 'Digitization', icon: <ScanLine className="h-5 w-5" />, requiredModule: 'digitization' },
  // Dispatcher
  { path: '/dispatch-dashboard', label: 'Dispatch Dashboard', icon: <LayoutDashboard className="h-5 w-5" />, requiredModule: 'dispatch-dashboard' },
  { path: '/incidents', label: 'Incidents', icon: <AlertCircle className="h-5 w-5" />, requiredModule: 'incidents' },
  { path: '/map-view', label: 'Map View', icon: <Map className="h-5 w-5" />, requiredModule: 'map-view' },
  { path: '/events', label: 'Events', icon: <Calendar className="h-5 w-5" />, requiredModule: 'events' },
  { path: '/transfer-requests', label: 'Transfer Requests', icon: <Radio className="h-5 w-5" />, requiredModule: 'transfer-requests' },
  // Driver
  { path: '/assigned-incidents', label: 'Assigned Incidents', icon: <ClipboardList className="h-5 w-5" />, requiredModule: 'assigned-incidents' },
  { path: '/driver-events', label: 'My Events', icon: <Calendar className="h-5 w-5" />, requiredModule: 'driver-events' },
  // Platform Admin
  { path: '/platform-dashboard', label: 'Platform Dashboard', icon: <Globe className="h-5 w-5" />, requiredModule: 'platform-dashboard' },
  { path: '/platform-organizations', label: 'Organizations', icon: <Building className="h-5 w-5" />, requiredModule: 'platform-organizations' },
  { path: '/platform-relationships', label: 'Relationships', icon: <Shield className="h-5 w-5" />, requiredModule: 'platform-relationships' },
  { path: '/platform-audit', label: 'Platform Audit Logs', icon: <FileCheck className="h-5 w-5" />, requiredModule: 'platform-audit' },
  { path: '/platform-billing', label: 'Billing', icon: <CreditCard className="h-5 w-5" />, requiredModule: 'platform-billing' },
  { path: '/platform-settings', label: 'Platform Settings', icon: <Settings className="h-5 w-5" />, requiredModule: 'platform-settings' },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { hasAccess, currentUser, logout } = useRole();
  const navigate = useNavigate();

  const accessibleItems = navigationItems.filter(item => hasAccess(item.requiredModule));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    onClose();
  };

  const roleLabel = currentUser ? {
    'platform-admin': 'Platform Administrator',
    admin: 'System Administrator',
    inventory: 'Inventory Officer',
    claims: 'Claims Officer',
    'claims-supervisor': 'Claims Supervisor',
    dispatcher: 'Emergency Dispatcher',
    driver: 'Ambulance Driver',
  }[currentUser.role] : '';

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r transform transition-transform duration-300 ease-in-out",
          "flex flex-col",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="lg:hidden absolute right-4 top-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="px-6 py-4 border-b bg-gray-50">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Access Level</p>
          <p className="text-sm font-semibold text-gray-900 mt-0.5">{roleLabel}</p>
          {currentUser?.tenantName && (
            <p className="text-xs text-gray-500 mt-1">{currentUser.tenantName}</p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-3">
          <div className="space-y-1">
            {accessibleItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-red-50 text-red-700"
                      : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                  )
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="border-t">
          <div className="p-4 border-b">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
          <div className="p-4 text-center">
            <p className="text-xs text-gray-400">Powered by <span className="font-semibold text-gray-600">CassavaAI</span></p>
          </div>
        </div>
      </aside>
    </>
  );
}
