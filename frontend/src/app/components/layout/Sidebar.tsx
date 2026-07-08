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
  Sparkles,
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
  { path: '/warehouse', label: 'Warehouse', icon: <Package className="h-5 w-5" />, requiredModule: 'warehouse' },
  { path: '/ambulance-inventory', label: 'Ambulance Inventory', icon: <Truck className="h-5 w-5" />, requiredModule: 'ambulance-inventory' },
  { path: '/base-inventory', label: 'Base Inventory', icon: <Building2 className="h-5 w-5" />, requiredModule: 'base-inventory' },
  { path: '/jump-bag-inventory', label: 'Jump Bag Inventory', icon: <Package className="h-5 w-5" />, requiredModule: 'jump-bag-inventory' },
  { path: '/inventory-dispatch', label: 'Inventory Dispatch', icon: <Truck className="h-5 w-5" />, requiredModule: 'inventory-dispatch' },
  { path: '/inventory-purchase-requests', label: 'Purchase Requests', icon: <FileText className="h-5 w-5" />, requiredModule: 'inventory-purchase-requests' },
  { path: '/inventory-approvals', label: 'Inventory Approvals', icon: <Shield className="h-5 w-5" />, requiredModule: 'inventory-approvals' },
  { path: '/inventory-supervisor-decisions', label: 'Decision History', icon: <FileCheck className="h-5 w-5" />, requiredModule: 'inventory-supervisor-decisions' },
  { path: '/inventory-report', label: 'Inventory Report', icon: <FileText className="h-5 w-5" />, requiredModule: 'inventory-report' },
  // Claims Processing
  { path: '/claims', label: 'Claims Dashboard', icon: <LayoutDashboard className="h-5 w-5" />, requiredModule: 'claims' },
  { path: '/claims/list', label: 'All Claims', icon: <CreditCard className="h-5 w-5" />, requiredModule: 'claims-list' },
  { path: '/claims/intake', label: 'New Claim', icon: <FileText className="h-5 w-5" />, requiredModule: 'claims-intake' },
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
  // AI Insights
  { path: '/insights', label: 'AI Insights', icon: <Sparkles className="h-5 w-5" />, requiredModule: 'insights' },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { hasAccess, currentUser, logout } = useRole();
  const navigate = useNavigate();

  const accessibleItems = navigationItems.filter(item => hasAccess(item.requiredModule));
  const dashboardItem = accessibleItems.find((item) => item.path === '/dashboard');
  const inventoryPaths = new Set([
    '/warehouse',
    '/inventory-dispatch',
    '/ambulance-inventory',
    '/base-inventory',
    '/jump-bag-inventory',
    '/inventory-purchase-requests',
    '/inventory-approvals',
    '/inventory-supervisor-decisions',
  ]);
  const reportPaths = new Set(['/inventory-report']);
  const claimsPaths = new Set(['/claims', '/claims/list', '/claims/intake', '/documents', '/digitization']);
  const inventoryItems = accessibleItems.filter((item) => inventoryPaths.has(item.path));
  const reportItems = accessibleItems.filter((item) => reportPaths.has(item.path));
  const claimsItems = accessibleItems.filter((item) => claimsPaths.has(item.path));
  const otherItems = accessibleItems.filter(
    (item) => item.path !== '/dashboard' && !inventoryPaths.has(item.path) && !reportPaths.has(item.path) && !claimsPaths.has(item.path),
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    onClose();
  };

  const roleLabel = currentUser ? {
    platform_admin: 'Platform Administrator',
    admin: 'System Administrator',
    inventory: 'Inventory Officer',
    inventory_supervisor: 'Inventory Supervisor',
    claims: 'Claims Officer',
    claims_supervisor: 'Claims Supervisor',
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

        <div className="px-4 pt-4 pb-3 border-b bg-white">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 shrink-0 rounded-md bg-red-600 text-white flex items-center justify-center text-sm font-bold">
              M
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 leading-tight">MARS EMS</p>
              <p className="text-xs text-gray-500 leading-tight truncate">MARS EMS Zimbabwe</p>
            </div>
          </div>
          <div className="mt-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2">
            <p className="text-[10px] text-gray-500 uppercase tracking-wide">Access Level</p>
            <p className="text-sm font-semibold text-gray-900 leading-tight">{roleLabel}</p>
            {currentUser?.tenantName && (
              <p className="text-xs text-gray-500 mt-0.5 leading-tight">{currentUser.tenantName}</p>
            )}
          </div>
          <div className="mt-3 border-b border-gray-200" />
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3">
          <div className="space-y-1.5">
            {dashboardItem ? (
              <NavLink
                key={dashboardItem.path}
                to={dashboardItem.path}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors border-l-[3px] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0",
                    isActive
                      ? "bg-red-100/80 text-red-700 border-l-red-600"
                      : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                  )
                }
              >
                {dashboardItem.icon}
                <span>{dashboardItem.label}</span>
              </NavLink>
            ) : null}

            {inventoryItems.length > 0 ? (
              <div className="pt-2">
                <p className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">Inventory</p>
                <div className="space-y-1">
                  {inventoryItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors border-l-[3px] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0",
                          isActive
                            ? "bg-red-100/80 text-red-700 border-l-red-600"
                            : "border-l-transparent text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        )
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ) : null}

            {reportItems.length > 0 ? (
              <div className="pt-2">
                <p className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">Reports</p>
                <div className="space-y-1">
                  {reportItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors border-l-[3px] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0",
                          isActive
                            ? "bg-red-100/80 text-red-700 border-l-red-600"
                            : "border-l-transparent text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        )
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ) : null}

            {claimsItems.length > 0 ? (
              <div className="pt-2">
                <p className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">Claims Processing</p>
                <div className="space-y-1">
                  {claimsItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors border-l-[3px] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0",
                          isActive
                            ? "bg-red-100/80 text-red-700 border-l-red-600"
                            : "border-l-transparent text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        )
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ) : null}

            {otherItems.length > 0 ? (
              <div className="pt-2">
                <p className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">Navigation</p>
                <div className="space-y-1">
                  {otherItems.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          "w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors border-l-[3px] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0",
                          isActive
                            ? "bg-red-100/80 text-red-700 border-l-red-600"
                            : "border-l-transparent text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        )
                      }
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </nav>

        <div className="mt-auto border-t">
          <div className="px-3 pt-3">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition-colors border-l-[3px] border-l-transparent [&>svg]:h-[18px] [&>svg]:w-[18px]"
            >
              <LogOut />
              <span>Logout</span>
            </button>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] text-gray-400">Powered by <span className="font-semibold text-gray-500">CassavaAI</span></p>
          </div>
        </div>
      </aside>
    </>
  );
}
