import { 
  FileText, 
  Search, 
  Filter, 
  Download, 
  RefreshCw,
  Calendar,
  User,
  Shield,
  Activity,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Eye,
} from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';

interface AuditLog {
  id: string;
  timestamp: string;
  tenantId: string;
  tenantName: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  category: 'security' | 'data' | 'system' | 'billing' | 'relationship';
  severity: 'info' | 'warning' | 'critical';
  details: string;
  ipAddress: string;
  userAgent: string;
  metadata?: Record<string, unknown>;
}

// Mock audit logs
const mockAuditLogs: AuditLog[] = [
  {
    id: 'AUDIT-001',
    timestamp: '2026-01-19T14:30:00Z',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    userId: 'admin-001',
    userName: 'Sarah Moyo',
    userRole: 'Admin',
    action: 'User Login',
    category: 'security',
    severity: 'info',
    details: 'Admin user successfully logged in',
    ipAddress: '196.44.123.45',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  },
  {
    id: 'AUDIT-002',
    timestamp: '2026-01-19T14:15:00Z',
    tenantId: 'RESCUE-001',
    tenantName: 'Rescue 24/7 Harare',
    userId: 'platform-admin-001',
    userName: 'Marcus Chen',
    userRole: 'Platform Admin',
    action: 'Organization Created',
    category: 'data',
    severity: 'info',
    details: 'New tenant organization created: Rescue 24/7 Harare',
    ipAddress: '41.79.231.12',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    metadata: {
      tenantId: 'RESCUE-001',
      subscriptionPlan: 'Enterprise',
      modules: ['dispatch', 'claims', 'inventory'],
    },
  },
  {
    id: 'AUDIT-003',
    timestamp: '2026-01-19T13:45:00Z',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    userId: 'inv-001',
    userName: 'John Ncube',
    userRole: 'Inventory Officer',
    action: 'Stock Replenishment',
    category: 'data',
    severity: 'info',
    details: 'Critical inventory items replenished at Central Depot',
    ipAddress: '196.44.123.67',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
  },
  {
    id: 'AUDIT-004',
    timestamp: '2026-01-19T13:30:00Z',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    userId: 'unknown',
    userName: 'Unknown User',
    userRole: 'Unknown',
    action: 'Failed Login Attempt',
    category: 'security',
    severity: 'warning',
    details: 'Multiple failed login attempts detected from suspicious IP',
    ipAddress: '185.220.101.44',
    userAgent: 'curl/7.68.0',
  },
  {
    id: 'AUDIT-005',
    timestamp: '2026-01-19T12:00:00Z',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    userId: 'platform-admin-001',
    userName: 'Marcus Chen',
    userRole: 'Platform Admin',
    action: 'Relationship Established',
    category: 'relationship',
    severity: 'info',
    details: 'Mutual-aid agreement created between MARS EMS and Rescue 24/7',
    ipAddress: '41.79.231.12',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    metadata: {
      initiatorTenant: 'MARS-001',
      receiverTenant: 'RESCUE-001',
      relationshipType: 'mutual-aid',
    },
  },
  {
    id: 'AUDIT-006',
    timestamp: '2026-01-19T11:30:00Z',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    userId: 'platform-admin-001',
    userName: 'Marcus Chen',
    userRole: 'Platform Admin',
    action: 'Subscription Updated',
    category: 'billing',
    severity: 'info',
    details: 'Subscription plan upgraded to Enterprise',
    ipAddress: '41.79.231.12',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    metadata: {
      previousPlan: 'Professional',
      newPlan: 'Enterprise',
      effectiveDate: '2026-02-01',
    },
  },
  {
    id: 'AUDIT-007',
    timestamp: '2026-01-19T10:45:00Z',
    tenantId: 'SYSTEM',
    tenantName: 'Platform System',
    userId: 'system',
    userName: 'System',
    userRole: 'System',
    action: 'Database Backup',
    category: 'system',
    severity: 'info',
    details: 'Automated daily database backup completed successfully',
    ipAddress: '127.0.0.1',
    userAgent: 'System/1.0',
    metadata: {
      backupSize: '2.4 GB',
      duration: '45 minutes',
    },
  },
  {
    id: 'AUDIT-008',
    timestamp: '2026-01-19T09:00:00Z',
    tenantId: 'RESCUE-001',
    tenantName: 'Rescue 24/7 Harare',
    userId: 'platform-admin-001',
    userName: 'Marcus Chen',
    userRole: 'Platform Admin',
    action: 'Data Export',
    category: 'data',
    severity: 'warning',
    details: 'Large data export initiated for compliance audit',
    ipAddress: '41.79.231.12',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    metadata: {
      recordCount: 15000,
      dateRange: '2025-01-01 to 2025-12-31',
      format: 'CSV',
    },
  },
  {
    id: 'AUDIT-009',
    timestamp: '2026-01-18T16:30:00Z',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    userId: 'claims-supervisor-001',
    userName: 'Alice Moyo',
    userRole: 'Claims Supervisor',
    action: 'Bulk Claims Reassignment',
    category: 'data',
    severity: 'info',
    details: 'Reassigned 25 claims to balance workload',
    ipAddress: '196.44.123.89',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  },
  {
    id: 'AUDIT-010',
    timestamp: '2026-01-18T15:00:00Z',
    tenantId: 'SYSTEM',
    tenantName: 'Platform System',
    userId: 'system',
    userName: 'System',
    userRole: 'System',
    action: 'Security Scan',
    category: 'security',
    severity: 'critical',
    details: 'Potential security vulnerability detected and auto-patched',
    ipAddress: '127.0.0.1',
    userAgent: 'System/1.0',
    metadata: {
      vulnerability: 'CVE-2026-001234',
      severity: 'High',
      patchApplied: true,
    },
  },
];

const categoryConfig = {
  security: { label: 'Security', color: 'text-red-700', bgColor: 'bg-red-100', icon: Shield },
  data: { label: 'Data', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: FileText },
  system: { label: 'System', color: 'text-purple-700', bgColor: 'bg-purple-100', icon: Activity },
  billing: { label: 'Billing', color: 'text-green-700', bgColor: 'bg-green-100', icon: FileText },
  relationship: { label: 'Relationship', color: 'text-indigo-700', bgColor: 'bg-indigo-100', icon: Shield },
};

const severityConfig = {
  info: { label: 'Info', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: CheckCircle2 },
  warning: { label: 'Warning', color: 'text-yellow-700', bgColor: 'bg-yellow-100', icon: AlertCircle },
  critical: { label: 'Critical', color: 'text-red-700', bgColor: 'bg-red-100', icon: XCircle },
};

export function PlatformAuditLogs() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [tenantFilter, setTenantFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const filteredLogs = mockAuditLogs.filter(log => {
    const matchesSearch = 
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || log.category === categoryFilter;
    const matchesSeverity = severityFilter === 'all' || log.severity === severityFilter;
    const matchesTenant = tenantFilter === 'all' || log.tenantId === tenantFilter;

    return matchesSearch && matchesCategory && matchesSeverity && matchesTenant;
  });

  const uniqueTenants = Array.from(new Set(mockAuditLogs.map(log => log.tenantId)));

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleExport = () => {
    console.log('Exporting audit logs...');
    // In production, generate CSV/Excel export
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Platform Audit Logs</h1>
            <p className="text-gray-600 mt-1">Cross-tenant security and activity monitoring</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Events</p>
                  <p className="text-2xl font-bold text-gray-900">{mockAuditLogs.length}</p>
                </div>
                <Activity className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Security</p>
                  <p className="text-2xl font-bold text-red-600">
                    {mockAuditLogs.filter(l => l.category === 'security').length}
                  </p>
                </div>
                <Shield className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Critical</p>
                  <p className="text-2xl font-bold text-red-600">
                    {mockAuditLogs.filter(l => l.severity === 'critical').length}
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Warnings</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {mockAuditLogs.filter(l => l.severity === 'warning').length}
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Tenants</p>
                  <p className="text-2xl font-bold text-gray-900">{uniqueTenants.length}</p>
                </div>
                <Shield className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by action, user, tenant, or details..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="security">Security</SelectItem>
              <SelectItem value="data">Data</SelectItem>
              <SelectItem value="system">System</SelectItem>
              <SelectItem value="billing">Billing</SelectItem>
              <SelectItem value="relationship">Relationship</SelectItem>
            </SelectContent>
          </Select>

          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severities</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>

          <Select value={tenantFilter} onValueChange={setTenantFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Tenant" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tenants</SelectItem>
              {uniqueTenants.map(tenantId => (
                <SelectItem key={tenantId} value={tenantId}>
                  {mockAuditLogs.find(l => l.tenantId === tenantId)?.tenantName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="flex-1 overflow-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Activity Log</span>
              <Badge variant="outline">{filteredLogs.length} events</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredLogs.map((log) => {
                const CategoryIcon = categoryConfig[log.category].icon;
                const SeverityIcon = severityConfig[log.severity].icon;

                return (
                  <div
                    key={log.id}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => setSelectedLog(log)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${categoryConfig[log.category].bgColor}`}>
                          <CategoryIcon className={`h-5 w-5 ${categoryConfig[log.category].color}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-gray-900">{log.action}</span>
                            <Badge className={`${severityConfig[log.severity].bgColor} ${severityConfig[log.severity].color} text-xs`}>
                              {severityConfig[log.severity].label}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">{log.details}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500 mt-3 pt-3 border-t">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span>{log.userName}</span>
                          <Badge variant="outline" className="text-xs">
                            {log.userRole}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          <span>{log.tenantName}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatTimestamp(log.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredLogs.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">No audit logs found</p>
                  <p className="text-sm text-gray-500 mt-1">Try adjusting your filters</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detail Dialog */}
      {selectedLog && (
        <Dialog open onOpenChange={() => setSelectedLog(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Audit Log Details</DialogTitle>
              <DialogDescription>Event ID: {selectedLog.id}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Action & Severity */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Action</p>
                  <p className="font-semibold text-gray-900">{selectedLog.action}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Severity</p>
                  <Badge className={`${severityConfig[selectedLog.severity].bgColor} ${severityConfig[selectedLog.severity].color}`}>
                    {severityConfig[selectedLog.severity].label}
                  </Badge>
                </div>
              </div>

              {/* User & Tenant */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">User</p>
                  <p className="font-semibold text-gray-900">{selectedLog.userName}</p>
                  <p className="text-sm text-gray-500">{selectedLog.userRole}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Tenant</p>
                  <p className="font-semibold text-gray-900">{selectedLog.tenantName}</p>
                  <p className="text-sm text-gray-500">{selectedLog.tenantId}</p>
                </div>
              </div>

              {/* Details */}
              <div>
                <p className="text-sm text-gray-600 mb-1">Details</p>
                <p className="text-gray-900">{selectedLog.details}</p>
              </div>

              {/* Technical */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <div>
                  <p className="text-xs text-gray-600">Timestamp</p>
                  <p className="text-sm font-mono text-gray-900">
                    {new Date(selectedLog.timestamp).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">IP Address</p>
                  <p className="text-sm font-mono text-gray-900">{selectedLog.ipAddress}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">User Agent</p>
                  <p className="text-sm font-mono text-gray-900">{selectedLog.userAgent}</p>
                </div>
              </div>

              {/* Metadata */}
              {selectedLog.metadata && (
                <div>
                  <p className="text-sm text-gray-600 mb-2">Additional Metadata</p>
                  <pre className="bg-gray-900 text-gray-100 rounded-lg p-4 text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
