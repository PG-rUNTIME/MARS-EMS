import { useState } from 'react';
import {
  ClipboardList,
  Users,
  TrendingUp,
  AlertTriangle,
  Clock,
  DollarSign,
  CheckCircle2,
  XCircle,
  Activity,
  BarChart3,
  Eye,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import type { ClaimsOversightStats, WorkloadDistribution, ClaimAlert } from '@/app/types/claimsSupervisor';

interface ClaimsSupervisorDashboardProps {
  onNavigate?: (module: string) => void;
}

export function ClaimsSupervisorDashboard({ onNavigate }: ClaimsSupervisorDashboardProps) {
  const [stats] = useState<ClaimsOversightStats>({
    totalClaims: 1247,
    byStatus: {
      'new': 45,
      'in-progress': 234,
      'submitted': 456,
      'pending': 312,
      'paid': 178,
      'disputed': 18,
      'rejected': 4,
    },
    byAgingBucket: {
      '0-3-days': 456,
      '4-7-days': 342,
      '8-14-days': 289,
      '15-plus-days': 160,
    },
    slaCompliant: 1089,
    slaAtRisk: 98,
    slaBreached: 60,
    averageProcessingTime: 4.8,
    totalClaimValue: 4235678.50,
  });

  const [workloadDistribution] = useState<WorkloadDistribution[]>([
    {
      officerId: 'CLM-001',
      officerName: 'Grace Mutasa',
      claims: { new: 12, inProgress: 45, submitted: 89, pending: 56, total: 202 },
      workloadPercentage: 35,
    },
    {
      officerId: 'CLM-002',
      officerName: 'Tendai Moyo',
      claims: { new: 8, inProgress: 38, submitted: 67, pending: 42, total: 155 },
      workloadPercentage: 27,
    },
    {
      officerId: 'CLM-003',
      officerName: 'Patrick Ndlovu',
      claims: { new: 15, inProgress: 52, submitted: 98, pending: 78, total: 243 },
      workloadPercentage: 42,
    },
    {
      officerId: 'CLM-004',
      officerName: 'Rudo Chikwanda',
      claims: { new: 10, inProgress: 39, submitted: 76, pending: 48, total: 173 },
      workloadPercentage: 30,
    },
  ]);

  const [alerts] = useState<ClaimAlert[]>([
    {
      id: 'ALERT-001',
      type: 'sla-breach',
      severity: 'critical',
      title: 'SLA Breach',
      message: '15 claims have exceeded the 7-day processing SLA',
      createdAt: '2026-01-19T10:00:00Z',
      acknowledged: false,
    },
    {
      id: 'ALERT-002',
      type: 'overloaded-officer',
      severity: 'warning',
      title: 'Officer Overloaded',
      message: 'Patrick Ndlovu has 243 active claims (42% above average)',
      officerId: 'CLM-003',
      createdAt: '2026-01-19T09:30:00Z',
      acknowledged: false,
    },
    {
      id: 'ALERT-003',
      type: 'aging-claim',
      severity: 'warning',
      title: 'Aging Claims',
      message: '160 claims are older than 15 days',
      createdAt: '2026-01-19T08:00:00Z',
      acknowledged: false,
    },
  ]);

  const getWorkloadColor = (percentage: number) => {
    if (percentage >= 40) return 'text-red-600';
    if (percentage >= 30) return 'text-orange-600';
    return 'text-green-600';
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'warning':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'info':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-full">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardList className="h-6 w-6" />
          Claims Supervisor Dashboard
        </h1>
        <p className="text-gray-600 mt-1">Monitor claims performance, workload, and compliance across all officers</p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Claims</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalClaims}</p>
                <p className="text-xs text-gray-500 mt-1">All statuses</p>
              </div>
              <ClipboardList className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">SLA Compliant</p>
                <p className="text-2xl font-bold text-green-600">{stats.slaCompliant}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {((stats.slaCompliant / stats.totalClaims) * 100).toFixed(1)}%
                </p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">SLA At Risk</p>
                <p className="text-2xl font-bold text-orange-600">{stats.slaAtRisk}</p>
                <p className="text-xs text-gray-500 mt-1">Needs attention</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">SLA Breached</p>
                <p className="text-2xl font-bold text-red-600">{stats.slaBreached}</p>
                <p className="text-xs text-red-500 mt-1">Immediate action</p>
              </div>
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Claims by Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Claims by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(stats.byStatus).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-24 text-sm font-medium capitalize">{status.replace('-', ' ')}</div>
                    <div className="flex-1">
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden w-48">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${(count / stats.totalClaims) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{count}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Total Claim Value</span>
                <span className="font-bold text-green-600">
                  ${stats.totalClaimValue.toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Claims Aging
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">0-3 Days</p>
                  <p className="text-2xl font-bold text-green-600">{stats.byAgingBucket['0-3-days']}</p>
                </div>
                <div className="text-xs text-green-700">
                  {((stats.byAgingBucket['0-3-days'] / stats.totalClaims) * 100).toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">4-7 Days</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.byAgingBucket['4-7-days']}</p>
                </div>
                <div className="text-xs text-blue-700">
                  {((stats.byAgingBucket['4-7-days'] / stats.totalClaims) * 100).toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">8-14 Days</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.byAgingBucket['8-14-days']}</p>
                </div>
                <div className="text-xs text-orange-700">
                  {((stats.byAgingBucket['8-14-days'] / stats.totalClaims) * 100).toFixed(1)}%
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">15+ Days</p>
                  <p className="text-2xl font-bold text-red-600">{stats.byAgingBucket['15-plus-days']}</p>
                </div>
                <div className="text-xs text-red-700">
                  {((stats.byAgingBucket['15-plus-days'] / stats.totalClaims) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workload Distribution */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Workload Distribution
            </CardTitle>
            <Button variant="outline" size="sm">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Full Report
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {workloadDistribution.map((officer) => (
              <div key={officer.officerId} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">{officer.officerName}</h4>
                    <p className="text-xs text-gray-600">{officer.officerId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900">{officer.claims.total}</p>
                    <p className={`text-xs font-semibold ${getWorkloadColor(officer.workloadPercentage)}`}>
                      {officer.workloadPercentage}% load
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 mb-2">
                  <div className="text-center p-2 bg-white rounded">
                    <p className="text-xs text-gray-600">New</p>
                    <p className="text-sm font-bold text-gray-900">{officer.claims.new}</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded">
                    <p className="text-xs text-gray-600">In Progress</p>
                    <p className="text-sm font-bold text-blue-600">{officer.claims.inProgress}</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded">
                    <p className="text-xs text-gray-600">Submitted</p>
                    <p className="text-sm font-bold text-green-600">{officer.claims.submitted}</p>
                  </div>
                  <div className="text-center p-2 bg-white rounded">
                    <p className="text-xs text-gray-600">Pending</p>
                    <p className="text-sm font-bold text-orange-600">{officer.claims.pending}</p>
                  </div>
                </div>

                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      officer.workloadPercentage >= 40
                        ? 'bg-red-600'
                        : officer.workloadPercentage >= 30
                        ? 'bg-orange-600'
                        : 'bg-green-600'
                    }`}
                    style={{ width: `${officer.workloadPercentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Alerts & Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Active Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 border rounded-lg ${
                  alert.acknowledged ? 'opacity-50' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <Badge className={getAlertColor(alert.severity)}>
                      {alert.severity.toUpperCase()}
                    </Badge>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{alert.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Review
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Clock className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Avg Processing Time</p>
                <p className="text-2xl font-bold text-gray-900">{stats.averageProcessingTime} days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">SLA Compliance Rate</p>
                <p className="text-2xl font-bold text-green-600">
                  {((stats.slaCompliant / stats.totalClaims) * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <DollarSign className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Value Under Review</p>
                <p className="text-xl font-bold text-purple-600">
                  ${stats.totalClaimValue.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
