import { Bell, Menu, Search, User, LogOut, Settings, ShieldCheck, Building2, Globe } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import { Badge } from '@/app/components/ui/badge';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { useRole, defaultUsers, type UserRole } from '@/app/contexts/RoleContext';

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const { currentUser, setCurrentUser } = useRole();

  const roleLabels: Record<UserRole, string> = {
    'platform-admin': 'Platform Administrator',
    admin: 'System Administrator',
    inventory: 'Inventory Officer',
    claims: 'Claims Officer',
    'claims-supervisor': 'Claims Supervisor',
    dispatcher: 'Emergency Dispatcher',
    driver: 'Ambulance Driver',
  };

  const roleBadgeColors: Record<UserRole, string> = {
    'platform-admin': 'bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800',
    admin: 'bg-purple-100 text-purple-800',
    inventory: 'bg-blue-100 text-blue-800',
    claims: 'bg-green-100 text-green-800',
    'claims-supervisor': 'bg-teal-100 text-teal-800',
    dispatcher: 'bg-orange-100 text-orange-800',
    driver: 'bg-red-100 text-red-800',
  };

  const isPlatformAdmin = currentUser.role === 'platform-admin';

  return (
    <header className="h-16 border-b bg-white flex items-center justify-between px-4 lg:px-6 sticky top-0 z-40">
      {/* Left Section */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
        </Button>
        
        <div className="flex items-center gap-2">
          {isPlatformAdmin ? (
            <div className="h-10 w-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Globe className="h-6 w-6 text-white" />
            </div>
          ) : (
            <div className="h-10 w-10 bg-red-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">M</span>
            </div>
          )}
          <div className="hidden sm:block">
            <h1 className="font-bold text-lg text-gray-900">
              {isPlatformAdmin ? 'EMS Platform' : 'MARS EMS'}
            </h1>
            <p className="text-xs text-gray-500">
              {isPlatformAdmin ? 'Multi-Tenant Administration' : 'Management Platform'}
            </p>
          </div>
        </div>

        {/* Tenant Context Badge - Only for non-platform users */}
        {!isPlatformAdmin && currentUser.tenantName && (
          <Badge variant="outline" className="hidden lg:flex items-center gap-1.5 px-3 py-1">
            <Building2 className="h-3 w-3" />
            <span className="text-xs">{currentUser.tenantName}</span>
          </Badge>
        )}
      </div>

      {/* Center Section - Search */}
      <div className="hidden md:flex flex-1 max-w-md mx-4">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search incidents, patients, documents..."
            className="pl-10 w-full"
          />
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2">
        {/* Role Badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-50 border">
          <ShieldCheck className="h-4 w-4 text-gray-500" />
          <span className="text-xs font-medium text-gray-700">{roleLabels[currentUser.role]}</span>
        </div>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-red-600">
                3
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="max-h-96 overflow-y-auto">
              <div className="p-3 hover:bg-gray-50 cursor-pointer border-b">
                <p className="font-medium text-sm">Critical Incident Alert</p>
                <p className="text-xs text-gray-600 mt-1">Cardiac arrest - MARS-02 dispatched</p>
                <p className="text-xs text-gray-400 mt-1">5 minutes ago</p>
              </div>
              <div className="p-3 hover:bg-gray-50 cursor-pointer border-b">
                <p className="font-medium text-sm">Low Stock Alert</p>
                <p className="text-xs text-gray-600 mt-1">Oxygen cylinders below minimum</p>
                <p className="text-xs text-gray-400 mt-1">2 hours ago</p>
              </div>
              <div className="p-3 hover:bg-gray-50 cursor-pointer">
                <p className="font-medium text-sm">Claim Approved</p>
                <p className="text-xs text-gray-600 mt-1">CLM003 approved by Ecosure</p>
                <p className="text-xs text-gray-400 mt-1">3 hours ago</p>
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-red-600 text-white">
                  {currentUser.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium">{currentUser.name}</p>
                <p className="text-xs text-gray-500">{roleLabels[currentUser.role]}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div>
                <p className="font-medium">{currentUser.name}</p>
                <p className="text-xs text-gray-500 font-normal mt-0.5">{currentUser.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-gray-500">
              Switch Role (Demo)
            </DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers['platform-admin'])} className="bg-gradient-to-r from-blue-50 to-purple-50">
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-blue-600" />
                  <span>Platform Admin</span>
                </div>
                {currentUser.role === 'platform-admin' && <Badge className="ml-2 bg-gradient-to-r from-blue-600 to-purple-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers.admin)}>
              <div className="flex items-center justify-between w-full">
                <span>Admin</span>
                {currentUser.role === 'admin' && <Badge className="ml-2 bg-purple-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers.inventory)}>
              <div className="flex items-center justify-between w-full">
                <span>Inventory Officer</span>
                {currentUser.role === 'inventory' && <Badge className="ml-2 bg-blue-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers.claims)}>
              <div className="flex items-center justify-between w-full">
                <span>Claims Officer</span>
                {currentUser.role === 'claims' && <Badge className="ml-2 bg-green-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers['claims-supervisor'])}>
              <div className="flex items-center justify-between w-full">
                <span>Claims Supervisor</span>
                {currentUser.role === 'claims-supervisor' && <Badge className="ml-2 bg-teal-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers.dispatcher)}>
              <div className="flex items-center justify-between w-full">
                <span>Dispatcher</span>
                {currentUser.role === 'dispatcher' && <Badge className="ml-2 bg-orange-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentUser(defaultUsers.driver)}>
              <div className="flex items-center justify-between w-full">
                <span>Ambulance Driver</span>
                {currentUser.role === 'driver' && <Badge className="ml-2 bg-red-600">Active</Badge>}
              </div>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}