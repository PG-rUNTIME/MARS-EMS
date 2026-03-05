import { Bell, Menu, User, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/app/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { useRole, type UserRole } from '@/app/contexts/RoleContext';

interface HeaderProps {
  onMenuClick: () => void;
}

const roleLabels: Record<UserRole, string> = {
  'platform-admin': 'Platform Administrator',
  admin: 'System Administrator',
  inventory: 'Inventory Officer',
  claims: 'Claims Officer',
  'claims-supervisor': 'Claims Supervisor',
  dispatcher: 'Emergency Dispatcher',
  driver: 'Ambulance Driver',
};

export function Header({ onMenuClick }: HeaderProps) {
  const { currentUser, logout } = useRole();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!currentUser) return null;

  const initials = currentUser.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <header className="bg-white border-b px-4 py-3 flex items-center justify-between flex-shrink-0 z-30">
      {/* Left: hamburger + logo */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onMenuClick} className="lg:hidden">
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-xs">M</span>
          </div>
          <div className="hidden sm:block">
            <span className="font-bold text-gray-900">MARS EMS</span>
            {currentUser.tenantName && (
              <span className="text-xs text-gray-500 ml-2">{currentUser.tenantName}</span>
            )}
          </div>
        </div>
      </div>

      {/* Right: notifications + user menu */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-5 w-5" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 h-auto px-2 py-1">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-red-100 text-red-700 text-xs font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-gray-900 leading-none">{currentUser.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{roleLabels[currentUser.role]}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>
              <div>
                <p className="font-medium">{currentUser.name}</p>
                <p className="text-xs text-gray-500 font-normal">{currentUser.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="h-4 w-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
