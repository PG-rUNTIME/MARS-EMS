import React from 'react';
import { LayoutDashboard, FileText, Users, Settings, LogOut, Bell, User as UserIcon, Shield } from 'lucide-react';
import { cn } from '../../lib/utils';
import NotificationPanel from '../notifications/NotificationPanel';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: {
    email: string;
    displayName?: string;
    avatar?: string;
  };
  userRole?: string | null;
  onLogout: () => void;
  onProcessNotification: (callSheetNumber: string, notificationId: string) => void;
}

export default function DashboardLayout({ children, activeTab, setActiveTab, user, userRole, onLogout, onProcessNotification }: DashboardLayoutProps) {
  const isAdmin = userRole === 'admin' || 
                  ['admin@mars.co.zw', 'cuthbertmuseng@gmail.com', 'cuthbert.musengi@reseller.liquidc2.com'].includes(user.email);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'claims', label: 'Claims', icon: FileText },
    { id: 'members', label: 'Members', icon: Users },
    ...(isAdmin ? [{ id: 'users', label: 'Users', icon: Shield }] : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-mars-canvas font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-mars-navy text-white flex flex-col border-r border-white/5">
        <div className="p-6">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 bg-mars-accent rounded-lg flex items-center justify-center text-white font-black shadow-lg shadow-mars-accent/20">M</div>
            MARS
          </h1>
          <p className="text-[10px] text-white/40 uppercase tracking-[0.2em] mt-1">Claims Processing</p>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                activeTab === item.id 
                  ? "bg-mars-accent text-white shadow-lg shadow-mars-accent/25" 
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className={cn("w-5 h-5", activeTab === item.id ? "text-white" : "text-gray-500 group-hover:text-white")} />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button 
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold text-gray-900 capitalize">{activeTab}</h2>
          </div>
          <div className="flex items-center gap-6">
            <NotificationPanel onProcess={onProcessNotification} />
            <div className="flex items-center gap-3 pl-6 border-l border-gray-200">
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">{user.displayName || 'Claims Officer'}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              {user.avatar ? (
                <img 
                  src={user.avatar} 
                  alt={user.displayName || ''} 
                  className="w-10 h-10 rounded-full border border-gray-200 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-bold border border-gray-200">
                  <UserIcon className="w-5 h-5" />
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
