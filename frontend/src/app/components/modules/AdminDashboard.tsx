import { 
  Activity, 
  Users, 
  Ambulance,
  TrendingUp,
  AlertTriangle,
  Clock,
  DollarSign,
  Package,
  Shield,
  CheckCircle2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const responseTimeData = [
  { month: 'Jul', avgTime: 8.2, target: 10 },
  { month: 'Aug', avgTime: 7.8, target: 10 },
  { month: 'Sep', avgTime: 8.5, target: 10 },
  { month: 'Oct', avgTime: 7.9, target: 10 },
  { month: 'Nov', avgTime: 8.1, target: 10 },
  { month: 'Dec', avgTime: 7.5, target: 10 },
  { month: 'Jan', avgTime: 7.2, target: 10 },
];

const incidentTypeData = [
  { type: 'Cardiac', count: 145 },
  { type: 'Trauma', count: 98 },
  { type: 'Medical', count: 234 },
  { type: 'MVA', count: 67 },
  { type: 'Other', count: 89 },
];

const fleetStatusData = [
  { id: 'MARS-01', status: 'Available', location: 'Base A', crew: 'Full' },
  { id: 'MARS-02', status: 'On Scene', location: 'Harare CBD', crew: 'Full' },
  { id: 'MARS-03', status: 'Transporting', location: 'En route', crew: 'Full' },
  { id: 'MARS-04', status: 'Maintenance', location: 'Base A', crew: 'N/A' },
  { id: 'MARS-05', status: 'Available', location: 'Base B', crew: 'Full' },
];

const recentIncidents = [
  { id: 'INC-2026-089', type: 'Cardiac Arrest', priority: 'Critical', status: 'Dispatched', time: '5 min ago' },
  { id: 'INC-2026-088', type: 'Trauma', priority: 'High', status: 'On Scene', time: '12 min ago' },
  { id: 'INC-2026-087', type: 'Medical Emergency', priority: 'Medium', status: 'Resolved', time: '34 min ago' },
];

export function AdminDashboard() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">System Dashboard</h1>
        <p className="text-gray-600 mt-1">Enterprise-wide operational overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-gray-900">12</div>
                <p className="text-xs text-gray-500 mt-1">2 critical</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center">
                <Activity className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Avg Response Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-gray-900">7.2m</div>
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  15% better
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-50 flex items-center justify-center">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Fleet Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-gray-900">8/12</div>
                <p className="text-xs text-gray-500 mt-1">Available units</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center">
                <Ambulance className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-gray-900">24</div>
                <p className="text-xs text-gray-500 mt-1">Online now</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-50 flex items-center justify-center">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Response Time Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Response Time Trend</CardTitle>
            <CardDescription>Average response time vs. target (minutes)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={responseTimeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="avgTime" 
                  stroke="#DC2626" 
                  strokeWidth={2}
                  name="Avg Response Time"
                />
                <Line 
                  type="monotone" 
                  dataKey="target" 
                  stroke="#9CA3AF" 
                  strokeDasharray="5 5"
                  name="Target"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Incident Types */}
        <Card>
          <CardHeader>
            <CardTitle>Incident Distribution</CardTitle>
            <CardDescription>By incident type (Last 30 days)</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={incidentTypeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#DC2626" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Fleet Status and Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fleet Status */}
        <Card>
          <CardHeader>
            <CardTitle>Fleet Status</CardTitle>
            <CardDescription>Real-time ambulance availability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {fleetStatusData.map((vehicle) => (
                <div key={vehicle.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Ambulance className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="font-medium text-sm">{vehicle.id}</p>
                      <p className="text-xs text-gray-500">{vehicle.location}</p>
                    </div>
                  </div>
                  <Badge 
                    variant={
                      vehicle.status === 'Available' ? 'default' :
                      vehicle.status === 'Maintenance' ? 'destructive' :
                      'secondary'
                    }
                    className={
                      vehicle.status === 'Available' ? 'bg-green-100 text-green-800' :
                      vehicle.status === 'On Scene' ? 'bg-blue-100 text-blue-800' :
                      vehicle.status === 'Transporting' ? 'bg-purple-100 text-purple-800' :
                      ''
                    }
                  >
                    {vehicle.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Incidents */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Incidents</CardTitle>
            <CardDescription>Latest emergency calls</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentIncidents.map((incident) => (
                <div key={incident.id} className="flex items-start justify-between p-3 border rounded-lg">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{incident.id}</p>
                      <Badge 
                        variant={incident.priority === 'Critical' ? 'destructive' : 'default'}
                        className={
                          incident.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                          incident.priority === 'Medium' ? 'bg-blue-100 text-blue-800' :
                          ''
                        }
                      >
                        {incident.priority}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{incident.type}</p>
                    <p className="text-xs text-gray-500 mt-1">{incident.time}</p>
                  </div>
                  <Badge variant="outline">
                    {incident.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Health Indicators */}
      <Card>
        <CardHeader>
          <CardTitle>System Health</CardTitle>
          <CardDescription>All services operational</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">GPS Tracking</p>
                <p className="text-xs text-gray-500">Online</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Claims API</p>
                <p className="text-xs text-gray-500">Synced</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm font-medium">Inventory</p>
                <p className="text-xs text-gray-500">3 Low Stock</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Database</p>
                <p className="text-xs text-gray-500">99.9% uptime</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
