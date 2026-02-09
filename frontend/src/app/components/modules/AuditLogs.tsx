import { useState } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  User, 
  Clock,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Settings,
  Package,
  FileText,
  Users as UsersIcon
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';

interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  userId: string;
  role: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
  severity: 'info' | 'warning' | 'critical';
  status: 'success' | 'failed';
}

const mockAuditLogs: AuditLog[] = [
  {
    id: 'AUD-001',
    timestamp: '2026-01-16 14:32:15',
    user: 'Grace Mutasa',
    userId: 'claims-001',
    role: 'Claims Officer',
    action: 'Created Claim',
    module: 'Claims',
    details: 'Created claim CLM-2026-007 for patient John Banda',
    ipAddress: '196.43.231.45',
    severity: 'info',
    status: 'success',
  },
  {
    id: 'AUD-002',
    timestamp: '2026-01-16 14:28:03',
    user: 'John Ncube',
    userId: 'inv-001',
    role: 'Inventory Officer',
    action: 'Stock Issuance',
    module: 'Inventory',
    details: 'Issued 10x Morphine 10mg to Ambulance MARS-03',
    ipAddress: '196.43.231.52',
    severity: 'warning',
    status: 'success',
  },
  {
    id: 'AUD-003',
    timestamp: '2026-01-16 14:15:47',
    user: 'Sarah Moyo',
    userId: 'admin-001',
    role: 'System Administrator',
    action: 'User Created',
    module: 'Users',
    details: 'Created new user account for Tendai Chikwanha (Paramedic)',
    ipAddress: '196.43.231.10',
    severity: 'info',
    status: 'success',
  },
  {
    id: 'AUD-004',
    timestamp: '2026-01-16 14:10:22',
    user: 'Grace Mutasa',
    userId: 'claims-001',
    role: 'Claims Officer',
    action: 'Document Upload',
    module: 'Documents',
    details: 'Uploaded patient report for claim CLM-2026-006',
    ipAddress: '196.43.231.45',
    severity: 'info',
    status: 'success',
  },
  {
    id: 'AUD-005',
    timestamp: '2026-01-16 13:58:11',
    user: 'Sarah Moyo',
    userId: 'admin-001',
    role: 'System Administrator',
    action: 'Settings Modified',
    module: 'Settings',
    details: 'Updated API integration settings for Health 263',
    ipAddress: '196.43.231.10',
    severity: 'warning',
    status: 'success',
  },
  {
    id: 'AUD-006',
    timestamp: '2026-01-16 13:45:33',
    user: 'Unknown User',
    userId: 'inv-003',
    role: 'Inventory Officer',
    action: 'Login Failed',
    module: 'Authentication',
    details: 'Failed login attempt - incorrect password',
    ipAddress: '41.215.34.78',
    severity: 'critical',
    status: 'failed',
  },
];

const getModuleIcon = (module: string) => {
  switch (module) {
    case 'Claims': return <FileText className="h-4 w-4" />;
    case 'Inventory': return <Package className="h-4 w-4" />;
    case 'Users': return <UsersIcon className="h-4 w-4" />;
    case 'Settings': return <Settings className="h-4 w-4" />;
    case 'Documents': return <FileText className="h-4 w-4" />;
    default: return <Shield className="h-4 w-4" />;
  }
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'critical': return 'bg-red-100 text-red-800 border-red-200';
    case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    default: return 'bg-blue-100 text-blue-800 border-blue-200';
  }
};

export function AuditLogs() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModule, setFilterModule] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');

  const filteredLogs = mockAuditLogs.filter(log => {
    const matchesSearch = searchQuery === '' || 
      log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesModule = filterModule === 'all' || log.module === filterModule;
    const matchesSeverity = filterSeverity === 'all' || log.severity === filterSeverity;

    return matchesSearch && matchesModule && matchesSeverity;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
        <p className="text-gray-600 mt-1">System activity tracking and security monitoring</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-blue-600" />
              <span className="text-2xl font-bold">1,247</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Critical Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-2xl font-bold">3</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Requires attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold">24</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Currently logged in</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Failed Logins</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-orange-600" />
              <span className="text-2xl font-bold">8</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Log</CardTitle>
          <CardDescription>View and filter system activity and user actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by user, action, or details..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterModule} onValueChange={setFilterModule}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Module" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modules</SelectItem>
                <SelectItem value="Claims">Claims</SelectItem>
                <SelectItem value="Inventory">Inventory</SelectItem>
                <SelectItem value="Users">Users</SelectItem>
                <SelectItem value="Settings">Settings</SelectItem>
                <SelectItem value="Documents">Documents</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          {/* Audit Log Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Timestamp
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Action
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Module
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Details
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-sm text-gray-900">{log.timestamp}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{log.user}</p>
                          <p className="text-xs text-gray-500">{log.role}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-900">{log.action}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {getModuleIcon(log.module)}
                          <span className="text-sm text-gray-700">{log.module}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <p className="text-sm text-gray-600 truncate">{log.details}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Badge 
                            variant={log.status === 'success' ? 'default' : 'destructive'}
                            className={log.status === 'success' ? 'bg-green-100 text-green-800' : ''}
                          >
                            {log.status}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={getSeverityColor(log.severity)}
                          >
                            {log.severity}
                          </Badge>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filteredLogs.length === 0 && (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No audit logs found matching your filters</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
