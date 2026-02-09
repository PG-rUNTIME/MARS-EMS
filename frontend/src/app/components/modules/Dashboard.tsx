import { useRole } from '@/app/contexts/RoleContext';
import { AdminDashboard } from './AdminDashboard';
import { DriverDashboard } from './DriverDashboard';
import { 
  Activity, 
  Ambulance, 
  Users, 
  Clock, 
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Package
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { 
  LineChart, 
  Line, 
  BarChart,
  Bar,
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  dashboardStats, 
  incidentTrendData, 
  incidentTypeData,
  responseTimeData,
  incidents,
  ambulances
} from '@/app/utils/mockData';

const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6'];

export function Dashboard() {
  const { currentUser } = useRole();

  // Role-specific dashboards
  if (currentUser.role === 'admin') {
    return <AdminDashboard />;
  }

  // Driver Dashboard - Mobile-first interface
  if (currentUser.role === 'driver') {
    return <DriverDashboard driverName={currentUser.name} />;
  }

  // For inventory and claims users, show their respective focused dashboards
  if (currentUser.role === 'inventory') {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Dashboard</h1>
          <p className="text-gray-600 mt-1">Stock levels and inventory health</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">247</div>
              <p className="text-xs text-gray-500 mt-1">Across all bases</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Low Stock Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">8</div>
              <p className="text-xs text-gray-500 mt-1">Requires restocking</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Expiring Soon</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">5</div>
              <p className="text-xs text-gray-500 mt-1">Within 30 days</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick Access</CardTitle>
            <CardDescription>Inventory Officer workspace</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Access the Inventory module from the sidebar to manage stock levels, 
              process issuances, and track inventory movements.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (currentUser.role === 'claims') {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Claims Dashboard</h1>
          <p className="text-gray-600 mt-1">Claims processing and documentation overview</p>
        </div>
        
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Pending Claims</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{dashboardStats.claimsPending}</div>
              <p className="text-xs text-gray-500 mt-1">Awaiting submission</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Under Review</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">8</div>
              <p className="text-xs text-gray-500 mt-1">With medical aids</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Approved This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{dashboardStats.claimsApproved}</div>
              <p className="text-xs text-gray-500 mt-1">Total approved</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">$124,580</div>
              <p className="text-xs text-gray-500 mt-1">This month</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Claims by Status */}
          <Card>
            <CardHeader>
              <CardTitle>Claims by Status</CardTitle>
              <CardDescription>Current month breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Approved', value: 47 },
                      { name: 'Pending', value: 12 },
                      { name: 'Under Review', value: 8 },
                      { name: 'Disputed', value: 3 }
                    ]}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {[0, 1, 2, 3].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Claims Trend */}
          <Card>
            <CardHeader>
              <CardTitle>Claims Trend</CardTitle>
              <CardDescription>Last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={[
                    { day: 'Mon', submitted: 8, approved: 6 },
                    { day: 'Tue', submitted: 12, approved: 9 },
                    { day: 'Wed', submitted: 10, approved: 11 },
                    { day: 'Thu', submitted: 15, approved: 8 },
                    { day: 'Fri', submitted: 9, approved: 13 },
                    { day: 'Sat', submitted: 5, approved: 4 },
                    { day: 'Sun', submitted: 3, approved: 2 }
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="submitted" fill="#3B82F6" name="Submitted" />
                  <Bar dataKey="approved" fill="#10B981" name="Approved" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Provider Integration Status */}
        <Card>
          <CardHeader>
            <CardTitle>Provider Integration Status</CardTitle>
            <CardDescription>Real-time connection to medical aid providers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Health 263</h3>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="text-xs text-green-600">Connected</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500">Last sync: 2 minutes ago</p>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Pending</span>
                    <span className="font-medium">5</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Approved (24h)</span>
                    <span className="font-medium text-green-600">18</span>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Ecosure</h3>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="text-xs text-green-600">Connected</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500">Last sync: 5 minutes ago</p>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Pending</span>
                    <span className="font-medium">4</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Approved (24h)</span>
                    <span className="font-medium text-green-600">12</span>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Corporate Contracts</h3>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="text-xs text-green-600">Active</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500">15 active contracts</p>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Pending</span>
                    <span className="font-medium">3</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Processed (24h)</span>
                    <span className="font-medium text-green-600">9</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Claims & Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Recent Claims */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Claims</CardTitle>
              <CardDescription>Latest claim submissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { id: 'CLM089', patient: 'Sarah Johnson', amount: 1250, status: 'pending', provider: 'Health 263' },
                  { id: 'CLM088', patient: 'John Smith', amount: 890, status: 'approved', provider: 'Ecosure' },
                  { id: 'CLM087', patient: 'Mary Williams', amount: 2100, status: 'pending', provider: 'Corporate' },
                  { id: 'CLM086', patient: 'David Brown', amount: 650, status: 'paid', provider: 'Health 263' },
                ].map((claim) => (
                  <div key={claim.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium text-sm">{claim.id}</p>
                      <p className="text-xs text-gray-500">{claim.patient} • {claim.provider}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">${claim.amount}</p>
                      <Badge 
                        variant={claim.status === 'paid' ? 'default' : 'outline'} 
                        className={
                          claim.status === 'paid' ? 'bg-green-600' : 
                          claim.status === 'approved' ? 'bg-blue-600 text-white' : 
                          'bg-yellow-500 text-white'
                        }
                      >
                        {claim.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and workflows</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <button className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                    <Activity className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">New Claim Submission</p>
                    <p className="text-xs text-gray-500">Create and submit a new claim</p>
                  </div>
                </div>
              </button>

              <button className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Review Pending</p>
                    <p className="text-xs text-gray-500">Process pending claims</p>
                  </div>
                </div>
              </button>

              <button className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-yellow-100 flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Disputed Claims</p>
                    <p className="text-xs text-gray-500">Handle claim disputes</p>
                  </div>
                </div>
              </button>

              <button className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Monthly Report</p>
                    <p className="text-xs text-gray-500">Generate claims report</p>
                  </div>
                </div>
              </button>
            </CardContent>
          </Card>
        </div>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
            <CardDescription>Claims processing efficiency</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-blue-600">2.3 days</div>
                <p className="text-xs text-gray-600 mt-1">Avg. Processing Time</p>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-green-600">94%</div>
                <p className="text-xs text-gray-600 mt-1">Approval Rate</p>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-purple-600">$1,847</div>
                <p className="text-xs text-gray-600 mt-1">Avg. Claim Value</p>
              </div>
              <div className="text-center p-4 border rounded-lg">
                <div className="text-2xl font-bold text-orange-600">98%</div>
                <p className="text-xs text-gray-600 mt-1">Documentation Complete</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default dashboard (fallback)
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Operations Dashboard</h1>
        <p className="text-gray-500 mt-1">Real-time overview of MARS EMS operations</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active Incidents
            </CardTitle>
            <Activity className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboardStats.activeIncidents}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="destructive" className="text-xs">CRITICAL</Badge>
              <span className="text-xs text-gray-500">2 high priority</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Available Ambulances
            </CardTitle>
            <Ambulance className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboardStats.availableAmbulances}</div>
            <p className="text-xs text-gray-500 mt-2">
              of 5 total fleet
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Crew On Duty
            </CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboardStats.crewOnDuty}</div>
            <p className="text-xs text-gray-500 mt-2">
              Across all bases
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Avg Response Time
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{dashboardStats.responseTime}</div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="h-3 w-3 text-green-600" />
              <span className="text-xs text-green-600">12% better than target</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incident Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Incident Trends</CardTitle>
            <CardDescription>Last 7 months</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={incidentTrendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="incidents" 
                  stroke="#EF4444" 
                  strokeWidth={2}
                  name="Total Incidents"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Incident Types */}
        <Card>
          <CardHeader>
            <CardTitle>Incident Distribution</CardTitle>
            <CardDescription>By type - Current month</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={incidentTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ type, percentage }) => `${type} (${percentage}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {incidentTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Response Times */}
      <Card>
        <CardHeader>
          <CardTitle>Response Times by Hour</CardTitle>
          <CardDescription>Average response time throughout the day</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={responseTimeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis label={{ value: 'Minutes', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="time" fill="#3B82F6" name="Response Time (min)" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Recent Activity & Fleet Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Incidents */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Incidents</CardTitle>
            <CardDescription>Latest emergency responses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {incidents.slice(0, 3).map((incident) => (
                <div key={incident.id} className="flex items-start gap-3 pb-4 border-b last:border-0">
                  <div className={`h-2 w-2 rounded-full mt-2 ${
                    incident.priority === 'critical' ? 'bg-red-600' :
                    incident.priority === 'high' ? 'bg-orange-500' :
                    incident.priority === 'medium' ? 'bg-yellow-500' :
                    'bg-green-500'
                  }`} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">{incident.type}</p>
                      <Badge 
                        variant={
                          incident.status === 'completed' ? 'default' :
                          incident.status === 'on_scene' ? 'default' :
                          'destructive'
                        }
                        className={
                          incident.status === 'on_scene' ? 'bg-blue-600' :
                          incident.status === 'completed' ? 'bg-green-600' : ''
                        }
                      >
                        {incident.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{incident.location.address}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {incident.assignedAmbulance} • {new Date(incident.callTime).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Fleet Status */}
        <Card>
          <CardHeader>
            <CardTitle>Fleet Status</CardTitle>
            <CardDescription>Current ambulance availability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {ambulances.map((ambulance) => (
                <div key={ambulance.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Ambulance className="h-5 w-5 text-gray-600" />
                    <div>
                      <p className="font-medium text-sm">{ambulance.callSign}</p>
                      <p className="text-xs text-gray-500">{ambulance.type}</p>
                    </div>
                  </div>
                  <Badge 
                    variant={
                      ambulance.status === 'available' ? 'default' :
                      ambulance.status === 'dispatched' || ambulance.status === 'transporting' ? 'destructive' :
                      'secondary'
                    }
                    className={
                      ambulance.status === 'available' ? 'bg-green-600 hover:bg-green-700' :
                      ambulance.status === 'on_scene' ? 'bg-blue-600' : ''
                    }
                  >
                    {ambulance.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>System Alerts</CardTitle>
          <CardDescription>Important notifications requiring attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
              <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm text-red-900">Low Stock Alert</p>
                <p className="text-sm text-red-700 mt-1">3 items below minimum stock levels - immediate action required</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <Package className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm text-yellow-900">Expiring Items</p>
                <p className="text-sm text-yellow-700 mt-1">2 medication items expiring within 30 days</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm text-green-900">Claims Processing</p>
                <p className="text-sm text-green-700 mt-1">32 claims approved this month - payment processing on schedule</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}