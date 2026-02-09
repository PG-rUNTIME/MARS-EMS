import { useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Edit,
  Trash2,
  Users,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  MoreVertical,
  Settings,
  Eye,
  Power,
  AlertTriangle,
  TrendingUp,
  Globe,
  MapPin,
  Phone,
  Mail,
  Calendar,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import { CreateOrganizationDialog } from './CreateOrganizationDialog';
import { ConfigureOrganizationDialog } from './ConfigureOrganizationDialog';

interface Organization {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'trial' | 'suspended' | 'inactive';
  plan: 'starter' | 'professional' | 'enterprise';
  country: string;
  timezone: string;
  language: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  adminEmail: string;
  adminName: string;
  phone: string;
  address: string;
  users: number;
  maxUsers: number;
  ambulances: number;
  maxAmbulances: number;
  storageUsed: number;
  storageLimit: number;
  incidents: number;
  enabledModules: string[];
  createdAt: string;
  trialEndsAt?: string;
  lastActive: string;
  uptime: number;
}

export function Organizations() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const [organizations, setOrganizations] = useState<Organization[]>([
    {
      id: 'MARS-001',
      name: 'MARS EMS Zimbabwe',
      slug: 'mars-zw',
      status: 'active',
      plan: 'enterprise',
      country: 'Zimbabwe',
      timezone: 'Africa/Harare',
      language: 'en',
      primaryColor: '#DC2626',
      secondaryColor: '#991B1B',
      adminEmail: 'sarah.moyo@mars.co.zw',
      adminName: 'Sarah Moyo',
      phone: '+263 242 123 456',
      address: 'Harare, Zimbabwe',
      users: 127,
      maxUsers: 200,
      ambulances: 45,
      maxAmbulances: 50,
      storageUsed: 67.5,
      storageLimit: 100,
      incidents: 1453,
      enabledModules: ['dispatch', 'inventory', 'claims', 'digitization'],
      createdAt: '2022-01-15',
      lastActive: '2 minutes ago',
      uptime: 99.9,
    },
    {
      id: 'SWIFT-001',
      name: 'SwiftResponse Kenya',
      slug: 'swift-ke',
      status: 'active',
      plan: 'professional',
      country: 'Kenya',
      timezone: 'Africa/Nairobi',
      language: 'en',
      primaryColor: '#2563EB',
      secondaryColor: '#1E40AF',
      adminEmail: 'admin@swiftresponse.ke',
      adminName: 'James Ochieng',
      phone: '+254 20 123 4567',
      address: 'Nairobi, Kenya',
      users: 84,
      maxUsers: 100,
      ambulances: 28,
      maxAmbulances: 30,
      storageUsed: 42.3,
      storageLimit: 50,
      incidents: 892,
      enabledModules: ['dispatch', 'inventory', 'claims'],
      createdAt: '2022-06-20',
      lastActive: '5 minutes ago',
      uptime: 99.7,
    },
    {
      id: 'LIFE-001',
      name: 'LifeCare South Africa',
      slug: 'lifecare-za',
      status: 'trial',
      plan: 'professional',
      country: 'South Africa',
      timezone: 'Africa/Johannesburg',
      language: 'en',
      primaryColor: '#16A34A',
      secondaryColor: '#15803D',
      adminEmail: 'admin@lifecare.co.za',
      adminName: 'Nomsa Dlamini',
      phone: '+27 11 123 4567',
      address: 'Johannesburg, South Africa',
      users: 12,
      maxUsers: 100,
      ambulances: 5,
      maxAmbulances: 30,
      storageUsed: 2.1,
      storageLimit: 50,
      incidents: 45,
      enabledModules: ['dispatch', 'inventory'],
      createdAt: '2026-01-14',
      trialEndsAt: '2026-02-14',
      lastActive: '1 hour ago',
      uptime: 100,
    },
    {
      id: 'RAPID-001',
      name: 'RapidMed Nigeria',
      slug: 'rapidmed-ng',
      status: 'active',
      plan: 'enterprise',
      country: 'Nigeria',
      timezone: 'Africa/Lagos',
      language: 'en',
      primaryColor: '#9333EA',
      secondaryColor: '#7E22CE',
      adminEmail: 'admin@rapidmed.ng',
      adminName: 'Chinedu Okafor',
      phone: '+234 1 234 5678',
      address: 'Lagos, Nigeria',
      users: 156,
      maxUsers: 200,
      ambulances: 62,
      maxAmbulances: 75,
      storageUsed: 85.2,
      storageLimit: 150,
      incidents: 2134,
      enabledModules: ['dispatch', 'inventory', 'claims', 'digitization'],
      createdAt: '2021-11-10',
      lastActive: '10 minutes ago',
      uptime: 98.9,
    },
    {
      id: 'CITY-001',
      name: 'CityAmbulance Ghana',
      slug: 'cityamb-gh',
      status: 'suspended',
      plan: 'starter',
      country: 'Ghana',
      timezone: 'Africa/Accra',
      language: 'en',
      primaryColor: '#EA580C',
      secondaryColor: '#C2410C',
      adminEmail: 'admin@cityambulance.gh',
      adminName: 'Kwame Mensah',
      phone: '+233 30 123 4567',
      address: 'Accra, Ghana',
      users: 43,
      maxUsers: 50,
      ambulances: 12,
      maxAmbulances: 20,
      storageUsed: 15.6,
      storageLimit: 25,
      incidents: 0,
      enabledModules: ['dispatch', 'inventory'],
      createdAt: '2023-08-05',
      lastActive: '14 days ago',
      uptime: 0,
    },
  ]);

  const filteredOrganizations = organizations.filter(org => {
    const matchesSearch = 
      org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.country.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || org.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'trial':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'suspended':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'starter':
        return 'bg-gray-100 text-gray-800';
      case 'professional':
        return 'bg-blue-100 text-blue-800';
      case 'enterprise':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCreateOrganization = (orgData: Partial<Organization>) => {
    const newOrg: Organization = {
      id: `ORG-${Date.now()}`,
      slug: orgData.name?.toLowerCase().replace(/\s+/g, '-') || '',
      status: 'trial',
      users: 0,
      ambulances: 0,
      storageUsed: 0,
      incidents: 0,
      createdAt: new Date().toISOString(),
      lastActive: 'Just now',
      uptime: 100,
      trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      ...orgData as Organization,
    };
    
    setOrganizations([...organizations, newOrg]);
    setShowCreateDialog(false);
  };

  const handleUpdateOrganization = (orgData: Partial<Organization>) => {
    if (!selectedOrg) return;
    
    setOrganizations(organizations.map(org =>
      org.id === selectedOrg.id ? { ...org, ...orgData } : org
    ));
    setShowConfigDialog(false);
    setSelectedOrg(null);
  };

  const handleSuspendOrganization = (orgId: string) => {
    setOrganizations(organizations.map(org =>
      org.id === orgId ? { ...org, status: 'suspended' as const } : org
    ));
  };

  const handleActivateOrganization = (orgId: string) => {
    setOrganizations(organizations.map(org =>
      org.id === orgId ? { ...org, status: 'active' as const } : org
    ));
  };

  const handleDeleteOrganization = (orgId: string) => {
    if (confirm('Are you sure you want to delete this organization? This action cannot be undone.')) {
      setOrganizations(organizations.filter(org => org.id !== orgId));
    }
  };

  const stats = {
    total: organizations.length,
    active: organizations.filter(o => o.status === 'active').length,
    trial: organizations.filter(o => o.status === 'trial').length,
    suspended: organizations.filter(o => o.status === 'suspended').length,
  };

  return (
    <div className="p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Organizations</h1>
          <p className="text-gray-600 mt-1">Manage tenant organizations and configurations</p>
        </div>
        <Button
          onClick={() => setShowCreateDialog(true)}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Organization
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Organizations</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <Building2 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Trial</p>
                <p className="text-2xl font-bold text-blue-600">{stats.trial}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Suspended</p>
                <p className="text-2xl font-bold text-red-600">{stats.suspended}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search organizations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={filterStatus === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('all')}
              >
                All
              </Button>
              <Button
                variant={filterStatus === 'active' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('active')}
              >
                Active
              </Button>
              <Button
                variant={filterStatus === 'trial' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('trial')}
              >
                Trial
              </Button>
              <Button
                variant={filterStatus === 'suspended' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('suspended')}
              >
                Suspended
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Organizations Grid */}
      <div className="grid grid-cols-1 gap-4">
        {filteredOrganizations.map((org) => (
          <Card key={org.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  {/* Logo */}
                  <div
                    className="w-16 h-16 rounded-lg flex items-center justify-center text-white font-bold text-xl"
                    style={{ background: `linear-gradient(135deg, ${org.primaryColor}, ${org.secondaryColor})` }}
                  >
                    {org.name.substring(0, 2).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-bold text-gray-900">{org.name}</h3>
                      <Badge variant="outline" className="text-xs">{org.id}</Badge>
                      <Badge className={getStatusColor(org.status)}>
                        {org.status}
                      </Badge>
                      <Badge className={getPlanColor(org.plan)}>
                        {org.plan}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Globe className="h-4 w-4 text-gray-400" />
                        <span>{org.country}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span>{org.users}/{org.maxUsers} users</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Activity className="h-4 w-4 text-gray-400" />
                        <span>{org.incidents} incidents</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span>{org.uptime}% uptime</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        <span>{org.adminEmail}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>Created {org.createdAt}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Activity className="h-3 w-3" />
                        <span>Active {org.lastActive}</span>
                      </div>
                    </div>

                    {/* Usage Bars */}
                    <div className="mt-3 space-y-2">
                      <div>
                        <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                          <span>Storage</span>
                          <span>{org.storageUsed}GB / {org.storageLimit}GB</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full"
                            style={{ width: `${(org.storageUsed / org.storageLimit) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => {
                      setSelectedOrg(org);
                      setShowConfigDialog(true);
                    }}>
                      <Settings className="h-4 w-4 mr-2" />
                      Configure
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {org.status === 'suspended' ? (
                      <DropdownMenuItem onClick={() => handleActivateOrganization(org.id)}>
                        <Power className="h-4 w-4 mr-2" />
                        Activate
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => handleSuspendOrganization(org.id)}>
                        <AlertTriangle className="h-4 w-4 mr-2" />
                        Suspend
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => handleDeleteOrganization(org.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialogs */}
      <CreateOrganizationDialog
        open={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onCreate={handleCreateOrganization}
      />

      {selectedOrg && (
        <ConfigureOrganizationDialog
          open={showConfigDialog}
          onClose={() => {
            setShowConfigDialog(false);
            setSelectedOrg(null);
          }}
          organization={selectedOrg}
          onUpdate={handleUpdateOrganization}
        />
      )}
    </div>
  );
}
