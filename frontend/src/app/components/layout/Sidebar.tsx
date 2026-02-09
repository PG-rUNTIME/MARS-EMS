import { 
  LayoutDashboard, 
  Radio, 
  Package, 
  FileText, 
  Upload, 
  Users, 
  Settings, 
  ShieldCheck, 
  MapPin, 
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
  BarChart3,
  FileCheck
} from 'lucide-react';
import { cn } from '@/app/components/ui/utils';
import type { Module } from './Sidebar';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useRole } from '@/app/contexts/RoleContext';

export type Module = 
  | 'dashboard' 
  | 'dispatch' 
  | 'inventory'
  | 'inventory-dispatch'
  | 'ambulance-inventory'
  | 'inventory-report'
  | 'claims' 
  | 'documents' 
  | 'digitization'
  | 'users'
  | 'settings'
  | 'audit'
  | 'dispatch-dashboard'
  | 'incidents'
  | 'map-view'
  | 'events'
  | 'crew-management'
  | 'bases'
  | 'ambulance-management'
  | 'platform-dashboard'
  | 'platform-organizations'
  | 'platform-relationships'
  | 'platform-analytics'
  | 'platform-settings'
  | 'platform-audit'
  | 'platform-billing'
  | 'transfer-requests';

interface SidebarProps {
  activeModule: Module;
  onModuleChange: (module: Module) => void;
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  id: Module;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
  badgeVariant?: 'default' | 'destructive' | 'warning';
  requiredModule: string; // Maps to permission key
}

const navigationItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    requiredModule: 'dashboard',
  },
  {
    id: 'dispatch',
    label: 'Dispatch',
    icon: <Radio className="h-5 w-5" />,
    badge: 2,
    badgeVariant: 'destructive',
    requiredModule: 'dispatch',
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: <Package className="h-5 w-5" />,
    badge: 3,
    badgeVariant: 'warning',
    requiredModule: 'inventory',
  },
  {
    id: 'inventory-dispatch',
    label: 'Inventory Dispatch',
    icon: <Truck className="h-5 w-5" />,
    requiredModule: 'inventory-dispatch',
  },
  {
    id: 'ambulance-inventory',
    label: 'Ambulance Inventory',
    icon: <Truck className="h-5 w-5" />,
    requiredModule: 'ambulance-inventory',
  },
  {
    id: 'inventory-report',
    label: 'Inventory Report',
    icon: <FileText className="h-5 w-5" />,
    requiredModule: 'inventory-report',
  },
  {
    id: 'claims',
    label: 'Claims',
    icon: <CreditCard className="h-5 w-5" />,
    badge: 5,
    requiredModule: 'claims',
  },
  {
    id: 'documents',
    label: 'Documents',
    icon: <FolderOpen className="h-5 w-5" />,
    requiredModule: 'documents',
  },
  {
    id: 'digitization',
    label: 'Digitization',
    icon: <ScanLine className="h-5 w-5" />,
    requiredModule: 'digitization',
  },
  {
    id: 'users',
    label: 'System Users',
    icon: <Users className="h-5 w-5" />,
    requiredModule: 'users',
  },
  {
    id: 'crew-management',
    label: 'Crew Management',
    icon: <Users className="h-5 w-5" />,
    requiredModule: 'crew-management',
  },
  {
    id: 'ambulance-management',
    label: 'Ambulance Management',
    icon: <Truck className="h-5 w-5" />,
    requiredModule: 'ambulance-management',
  },
  {
    id: 'bases',
    label: 'Bases',
    icon: <Building2 className="h-5 w-5" />,
    requiredModule: 'bases',
  },
  {
    id: 'audit',
    label: 'Audit Logs',
    icon: <ScrollText className="h-5 w-5" />,
    requiredModule: 'audit',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: <Settings className="h-5 w-5" />,
    requiredModule: 'settings',
  },
  {
    id: 'dispatch-dashboard',
    label: 'Dispatch Dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    requiredModule: 'dispatch-dashboard',
  },
  {
    id: 'incidents',
    label: 'Incidents',
    icon: <AlertCircle className="h-5 w-5" />,
    requiredModule: 'incidents',
  },
  {
    id: 'map-view',
    label: 'Map View',
    icon: <Map className="h-5 w-5" />,
    requiredModule: 'map-view',
  },
  {
    id: 'events',
    label: 'Events',
    icon: <Calendar className="h-5 w-5" />,
    requiredModule: 'events',
  },
  {
    id: 'platform-dashboard',
    label: 'Platform Dashboard',
    icon: <Globe className="h-5 w-5" />,
    requiredModule: 'platform-dashboard',
  },
  {
    id: 'platform-organizations',
    label: 'Organizations',
    icon: <Shield className="h-5 w-5" />,
    requiredModule: 'platform-organizations',
  },
  {
    id: 'platform-relationships',
    label: 'Relationships',
    icon: <Shield className="h-5 w-5" />,
    requiredModule: 'platform-relationships',
  },
  {
    id: 'platform-analytics',
    label: 'Analytics',
    icon: <BarChart3 className="h-5 w-5" />,
    requiredModule: 'platform-analytics',
  },
  {
    id: 'platform-settings',
    label: 'Platform Settings',
    icon: <Settings className="h-5 w-5" />,
    requiredModule: 'platform-settings',
  },
  {
    id: 'platform-audit',
    label: 'Platform Audit Logs',
    icon: <FileCheck className="h-5 w-5" />,
    requiredModule: 'platform-audit',
  },
  {
    id: 'platform-billing',
    label: 'Billing',
    icon: <CreditCard className="h-5 w-5" />,
    requiredModule: 'platform-billing',
  },
  {
    id: 'transfer-requests',
    label: 'Transfer Requests',
    icon: <CreditCard className="h-5 w-5" />,
    requiredModule: 'transfer-requests',
  },
];

export function Sidebar({ activeModule, onModuleChange, isOpen, onClose }: SidebarProps) {
  const { hasAccess, currentUser, logout } = useRole();

  // Filter navigation items based on user role
  const accessibleItems = navigationItems.filter(item => hasAccess(item.requiredModule));

  const handleLogout = () => {
    logout();
    onClose();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r transform transition-transform duration-300 ease-in-out",
          "flex flex-col",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Close Button - Mobile Only */}
        <div className="lg:hidden absolute right-4 top-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Role Banner */}
        <div className="px-6 py-4 border-b bg-gray-50">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Access Level</p>
          <p className="text-sm font-semibold text-gray-900 mt-0.5">
            {currentUser.role === 'platform-admin' && 'Platform Administrator'}
            {currentUser.role === 'admin' && 'System Administrator'}
            {currentUser.role === 'inventory' && 'Inventory Officer'}
            {currentUser.role === 'claims' && 'Claims Officer'}
            {currentUser.role === 'claims-supervisor' && 'Claims Supervisor'}
            {currentUser.role === 'dispatcher' && 'Emergency Dispatcher'}
            {currentUser.role === 'driver' && 'Ambulance Driver'}
          </p>
          {currentUser.tenantName && (
            <p className="text-xs text-gray-500 mt-1">
              {currentUser.tenantName}
            </p>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-3">
          <div className="space-y-1">
            {accessibleItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onModuleChange(item.id);
                  onClose();
                }}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                  activeModule === item.id
                    ? "bg-red-50 text-red-700"
                    : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <div className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <Badge 
                    variant={
                      item.badgeVariant === 'destructive' ? 'destructive' :
                      item.badgeVariant === 'warning' ? 'default' :
                      'secondary'
                    }
                    className={cn(
                      item.badgeVariant === 'warning' && "bg-yellow-500 text-white hover:bg-yellow-600"
                    )}
                  >
                    {item.badge}
                  </Badge>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t">
          {/* Logout Button */}
          <div className="p-4 border-b">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>

          {/* Powered By */}
          <div className="p-4 text-center">
            <p className="text-xs text-gray-400">Powered by <span className="font-semibold text-gray-600">CassavaAI</span></p>
          </div>
        </div>
      </aside>
    </>
  );
}