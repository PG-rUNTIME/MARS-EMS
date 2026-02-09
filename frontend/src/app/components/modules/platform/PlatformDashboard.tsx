import { useState } from 'react';
import {
  Building2,
  Users,
  Activity,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Server,
  Shield,
  Globe,
  Zap,
  BarChart3,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';

interface OrganizationHealth {
  id: string;
  name: string;
  status: 'active' | 'trial' | 'suspended' | 'inactive';
  users: number;
  incidents: number;
  uptime: number;
  lastActive: string;
}

export function PlatformDashboard() {
  const [organizations] = useState<OrganizationHealth[]>([
    {
      id: 'MARS-001',
      name: 'MARS EMS Zimbabwe',
      status: 'active',
      users: 127,
      incidents: 1453,
      uptime: 99.9,
      lastActive: '2 minutes ago',
    },
    {
      id: 'SWIFT-001',
      name: 'SwiftResponse Kenya',
      status: 'active',
      users: 84,
      incidents: 892,
      uptime: 99.7,
      lastActive: '5 minutes ago',
    },
    {
      id: 'LIFE-001',
      name: 'LifeCare South Africa',
      status: 'trial',
      users: 12,
      incidents: 45,
      uptime: 100,
      lastActive: '1 hour ago',
    },
    {
      id: 'RAPID-001',
      name: 'RapidMed Nigeria',
      status: 'active',
      users: 156,
      incidents: 2134,
      uptime: 98.9,
      lastActive: '10 minutes ago',
    },
    {
      id: 'CITY-001',
      name: 'CityAmbulance Ghana',
      status: 'suspended',
      users: 43,
      incidents: 0,
      uptime: 0,
      lastActive: '14 days ago',
    },
  ]);

  const platformStats = {
    totalOrganizations: organizations.length,
    activeOrganizations: organizations.filter(o => o.status === 'active').length,
    totalUsers: organizations.reduce((sum, o) => sum + o.users, 0),
    totalIncidents: organizations.reduce((sum, o) => sum + o.incidents, 0),
    avgUptime: organizations.reduce((sum, o) => sum + o.uptime, 0) / organizations.length,
    revenue: 47850,
  };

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'trial':
        return <Clock className="h-4 w-4" />;
      case 'suspended':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  return (
    <div className="p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-full">
      {/* Platform Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg">
              <Globe className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Platform Dashboard</h1>
              <p className="text-sm text-gray-600">Multi-Tenant EMS Management Platform</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-green-100 text-green-800 border-green-300 px-3 py-1">
            <Activity className="h-3 w-3 mr-1" />
            All Systems Operational
          </Badge>
        </div>
      </div>

      {/* Platform Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600 uppercase">Organizations</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{platformStats.totalOrganizations}</p>
                <p className="text-xs text-green-600 mt-1">
                  <TrendingUp className="h-3 w-3 inline mr-1" />
                  {platformStats.activeOrganizations} active
                </p>
              </div>
              <Building2 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-600">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600 uppercase">Total Users</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{platformStats.totalUsers}</p>
                <p className="text-xs text-gray-500 mt-1">Across all tenants</p>
              </div>
              <Users className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-600">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600 uppercase">Incidents</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {platformStats.totalIncidents.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 mt-1">This month</p>
              </div>
              <Activity className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-600">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600 uppercase">Uptime</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {platformStats.avgUptime.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">Platform average</p>
              </div>
              <Server className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-600">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600 uppercase">Revenue</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ${platformStats.revenue.toLocaleString()}
                </p>
                <p className="text-xs text-green-600 mt-1">
                  <TrendingUp className="h-3 w-3 inline mr-1" />
                  +12.5% MoM
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-600">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-600 uppercase">Security</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">100%</p>
                <p className="text-xs text-gray-500 mt-1">Compliance rate</p>
              </div>
              <Shield className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Organization Health Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Organization Health Monitor</CardTitle>
              <CardDescription>Real-time status of all tenant organizations</CardDescription>
            </div>
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Analytics
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="p-2 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg">
                    <Building2 className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-gray-900">{org.name}</h4>
                      <Badge variant="outline" className="text-xs">
                        {org.id}
                      </Badge>
                      <Badge className={getStatusColor(org.status)}>
                        {getStatusIcon(org.status)}
                        <span className="ml-1">{org.status}</span>
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-600">
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        <span>{org.users} users</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Activity className="h-3 w-3" />
                        <span>{org.incidents} incidents</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Server className="h-3 w-3" />
                        <span>{org.uptime}% uptime</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>Active {org.lastActive}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                  <Button variant="outline" size="sm">
                    Configure
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* System Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-600" />
              System Performance
            </CardTitle>
            <CardDescription>Real-time platform metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">API Response Time</span>
                  <span className="text-sm font-bold text-green-600">127ms</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{ width: '85%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Database Load</span>
                  <span className="text-sm font-bold text-blue-600">34%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: '34%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Storage Usage</span>
                  <span className="text-sm font-bold text-purple-600">67%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-purple-600 h-2 rounded-full" style={{ width: '67%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Active Connections</span>
                  <span className="text-sm font-bold text-orange-600">423</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-orange-600 h-2 rounded-full" style={{ width: '42%' }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Recent Platform Activity
            </CardTitle>
            <CardDescription>Latest events across all organizations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">New organization onboarded</p>
                  <p className="text-xs text-gray-600">LifeCare South Africa started trial • 2 hours ago</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                <TrendingUp className="h-4 w-4 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Usage spike detected</p>
                  <p className="text-xs text-gray-600">MARS EMS Zimbabwe +45% incidents • 4 hours ago</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg">
                <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Payment reminder sent</p>
                  <p className="text-xs text-gray-600">RapidMed Nigeria invoice due • 6 hours ago</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg">
                <AlertCircle className="h-4 w-4 text-red-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Organization suspended</p>
                  <p className="text-xs text-gray-600">CityAmbulance Ghana payment failed • 14 days ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
