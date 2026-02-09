import { useState } from 'react';
import {
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Clock,
  DollarSign,
  Pill,
  Stethoscope,
  Wrench,
  ShoppingCart,
  Calendar,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Check,
  X,
  Download,
  FileText,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Progress } from '@/app/components/ui/progress';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { inventoryItems, dashboardStats } from '@/app/utils/mockData';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';

export function InventoryDashboard() {
  const [showAddItemDialog, setShowAddItemDialog] = useState(false);
  const [showRestockDialog, setShowRestockDialog] = useState(false);
  const [showAlertsDialog, setShowAlertsDialog] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);

  // Add Item form state
  const [newItem, setNewItem] = useState({
    name: '',
    category: '',
    currentStock: '',
    minStock: '',
    maxStock: '',
    unit: '',
    location: '',
    supplier: '',
    cost: '',
    expiryDate: '',
  });

  // Restock form state
  const [restockItem, setRestockItem] = useState('');
  const [restockQuantity, setRestockQuantity] = useState('');

  // Report form state
  const [reportType, setReportType] = useState('');
  const [reportPeriod, setReportPeriod] = useState('');

  const handleAddItem = () => {
    // Here you would typically send the data to your backend
    console.log('Adding new item:', newItem);
    setShowAddItemDialog(false);
    // Reset form
    setNewItem({
      name: '',
      category: '',
      currentStock: '',
      minStock: '',
      maxStock: '',
      unit: '',
      location: '',
      supplier: '',
      cost: '',
      expiryDate: '',
    });
  };

  const handleRestock = () => {
    // Here you would typically send the restock data to your backend
    console.log('Restocking item:', restockItem, 'Quantity:', restockQuantity);
    setShowRestockDialog(false);
    setRestockItem('');
    setRestockQuantity('');
  };

  const handleGenerateReport = () => {
    // Here you would typically generate a report
    console.log('Generating report:', reportType, 'Period:', reportPeriod);
    setShowReportDialog(false);
    setReportType('');
    setReportPeriod('');
  };

  // Calculate inventory metrics
  const totalItems = inventoryItems.length;
  const lowStockItems = inventoryItems.filter(
    item => item.currentStock < item.minStock
  ).length;
  
  const expiringItems = inventoryItems.filter(item => {
    if (!item.expiryDate) return false;
    const expiryDate = new Date(item.expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.floor((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 60 && daysUntilExpiry > 0;
  }).length;

  const totalValue = inventoryItems.reduce(
    (sum, item) => sum + item.cost * item.currentStock,
    0
  );

  const totalStockUnits = inventoryItems.reduce(
    (sum, item) => sum + item.currentStock,
    0
  );

  // Category breakdown
  const categoryData = [
    {
      name: 'Medical',
      count: inventoryItems.filter(item => item.category === 'medical').length,
      value: inventoryItems
        .filter(item => item.category === 'medical')
        .reduce((sum, item) => sum + item.cost * item.currentStock, 0),
      color: '#ef4444',
    },
    {
      name: 'Equipment',
      count: inventoryItems.filter(item => item.category === 'equipment').length,
      value: inventoryItems
        .filter(item => item.category === 'equipment')
        .reduce((sum, item) => sum + item.cost * item.currentStock, 0),
      color: '#f59e0b',
    },
    {
      name: 'Consumables',
      count: inventoryItems.filter(item => item.category === 'consumable').length,
      value: inventoryItems
        .filter(item => item.category === 'consumable')
        .reduce((sum, item) => sum + item.cost * item.currentStock, 0),
      color: '#3b82f6',
    },
    {
      name: 'Medication',
      count: inventoryItems.filter(item => item.category === 'medication').length,
      value: inventoryItems
        .filter(item => item.category === 'medication')
        .reduce((sum, item) => sum + item.cost * item.currentStock, 0),
      color: '#8b5cf6',
    },
  ];

  // Stock level distribution
  const stockLevelData = [
    {
      level: 'Critical',
      count: inventoryItems.filter(item => item.currentStock < item.minStock).length,
      color: '#ef4444',
    },
    {
      level: 'Low',
      count: inventoryItems.filter(
        item => item.currentStock >= item.minStock && 
        item.currentStock < item.minStock * 1.5
      ).length,
      color: '#f59e0b',
    },
    {
      level: 'Adequate',
      count: inventoryItems.filter(
        item => item.currentStock >= item.minStock * 1.5 && 
        item.currentStock < item.maxStock * 0.7
      ).length,
      color: '#10b981',
    },
    {
      level: 'Optimal',
      count: inventoryItems.filter(
        item => item.currentStock >= item.maxStock * 0.7
      ).length,
      color: '#06b6d4',
    },
  ];

  // Mock monthly trend data
  const monthlyTrendData = [
    { month: 'Aug', consumption: 850, restocked: 920, value: 12500 },
    { month: 'Sep', consumption: 780, restocked: 800, value: 11800 },
    { month: 'Oct', consumption: 920, restocked: 1100, value: 13200 },
    { month: 'Nov', consumption: 880, restocked: 950, value: 12900 },
    { month: 'Dec', consumption: 950, restocked: 1050, value: 14100 },
    { month: 'Jan', consumption: 820, restocked: 900, value: 13500 },
  ];

  // Top items by value
  const topValueItems = [...inventoryItems]
    .sort((a, b) => b.cost * b.currentStock - a.cost * a.currentStock)
    .slice(0, 5);

  // Items needing attention
  const criticalItems = inventoryItems
    .filter(item => item.currentStock < item.minStock)
    .slice(0, 5);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'medical':
        return <Stethoscope className="h-4 w-4" />;
      case 'equipment':
        return <Wrench className="h-4 w-4" />;
      case 'consumable':
        return <ShoppingCart className="h-4 w-4" />;
      case 'medication':
        return <Pill className="h-4 w-4" />;
      default:
        return <Package className="h-4 w-4" />;
    }
  };

  const getStockPercentage = (item: typeof inventoryItems[0]) => {
    return (item.currentStock / item.maxStock) * 100;
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Dashboard</h1>
          <p className="text-gray-600 mt-1">Real-time inventory analytics and insights</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Calendar className="h-4 w-4" />
            Last 30 Days
          </Button>
          <Button className="bg-red-600 hover:bg-red-700 gap-2">
            <Activity className="h-4 w-4" />
            View Full Inventory
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-red-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Total Items</CardTitle>
              <Package className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{totalItems}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="text-xs">
                {totalStockUnits.toLocaleString()} units
              </Badge>
              <div className="flex items-center text-xs text-green-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                +5.2%
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Low Stock Alerts</CardTitle>
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{lowStockItems}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="destructive" className="text-xs">
                Needs attention
              </Badge>
              <div className="flex items-center text-xs text-red-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                +2
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Expiring Soon</CardTitle>
              <Clock className="h-5 w-5 text-orange-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{expiringItems}</div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="text-xs border-orange-300 text-orange-700">
                Within 60 days
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Total Value</CardTitle>
              <DollarSign className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">
              ${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                Current stock
              </Badge>
              <div className="flex items-center text-xs text-green-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                +8.1%
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-red-600" />
              Inventory by Category
            </CardTitle>
            <CardDescription>Distribution across item categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any, props: any) => [
                      `${value} items ($${props.payload.value.toLocaleString()})`,
                      props.payload.name,
                    ]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {categoryData.map((category, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="text-sm font-medium">{category.name}</span>
                  </div>
                  <span className="text-sm text-gray-600">{category.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Stock Level Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-red-600" />
              Stock Level Distribution
            </CardTitle>
            <CardDescription>Items by stock status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockLevelData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="level" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {stockLevelData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-4">
              {stockLevelData.map((level, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: level.color }}
                    />
                    <span className="text-sm font-medium">{level.level}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">{level.count} items</span>
                    <span className="text-xs text-gray-500">
                      ({((level.count / totalItems) * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trend Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-red-600" />
            6-Month Inventory Trends
          </CardTitle>
          <CardDescription>Consumption vs. restocking patterns</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrendData}>
                <defs>
                  <linearGradient id="colorConsumption" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRestocked" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="consumption"
                  name="Consumed"
                  stroke="#ef4444"
                  fillOpacity={1}
                  fill="url(#colorConsumption)"
                />
                <Area
                  type="monotone"
                  dataKey="restocked"
                  name="Restocked"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#colorRestocked)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Row - Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Critical Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Critical Stock Levels
            </CardTitle>
            <CardDescription>Items requiring immediate attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {criticalItems.length > 0 ? (
                criticalItems.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="p-2 bg-red-100 rounded-lg">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm truncate">{item.name}</h4>
                          <p className="text-xs text-gray-600 mt-0.5">{item.location}</p>
                        </div>
                        <Badge variant="destructive" className="text-xs shrink-0">
                          {item.currentStock} {item.unit}
                        </Badge>
                      </div>
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-gray-600">Stock Level</span>
                          <span className="font-medium text-red-600">
                            {getStockPercentage(item).toFixed(0)}%
                          </span>
                        </div>
                        <Progress value={getStockPercentage(item)} className="h-1.5" />
                      </div>
                      <div className="flex items-center justify-between mt-2 text-xs">
                        <span className="text-gray-500">Min: {item.minStock}</span>
                        <span className="text-gray-500">Max: {item.maxStock}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">All items are adequately stocked</p>
                </div>
              )}
            </div>
            {criticalItems.length > 0 && (
              <Button variant="outline" className="w-full mt-4">
                View All Low Stock Items ({lowStockItems})
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Top Value Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              Top Items by Value
            </CardTitle>
            <CardDescription>Highest value inventory items</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topValueItems.map((item, idx) => {
                const itemValue = item.cost * item.currentStock;
                const percentageOfTotal = (itemValue / totalValue) * 100;
                
                return (
                  <div key={item.id} className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-700 font-bold text-sm shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm truncate">{item.name}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {item.category}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {item.currentStock} {item.unit}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-sm text-green-700">
                            ${itemValue.toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500">
                            {percentageOfTotal.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                      <div className="mt-2">
                        <Progress value={percentageOfTotal} className="h-1.5 bg-green-100" />
                      </div>
                      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                        <span>Unit: ${item.cost.toFixed(2)}</span>
                        <span>{item.location.split(' - ')[1]}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common inventory management tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setShowAddItemDialog(true)}>
              <Package className="h-6 w-6 text-red-600" />
              <span className="text-sm">Add New Item</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setShowRestockDialog(true)}>
              <TrendingUp className="h-6 w-6 text-green-600" />
              <span className="text-sm">Restock Items</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setShowAlertsDialog(true)}>
              <AlertTriangle className="h-6 w-6 text-amber-600" />
              <span className="text-sm">Review Alerts</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setShowReportDialog(true)}>
              <Activity className="h-6 w-6 text-blue-600" />
              <span className="text-sm">Generate Report</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Add Item Dialog */}
      <Dialog open={showAddItemDialog} onOpenChange={setShowAddItemDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add New Item</DialogTitle>
            <DialogDescription>
              Enter the details of the new inventory item.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category">Category</Label>
              <Select
                value={newItem.category}
                onValueChange={(value) => setNewItem({ ...newItem, category: value })}
                className="col-span-3"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category">
                    {newItem.category}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="medical">Medical</SelectItem>
                  <SelectItem value="equipment">Equipment</SelectItem>
                  <SelectItem value="consumable">Consumables</SelectItem>
                  <SelectItem value="medication">Medication</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="currentStock">Current Stock</Label>
              <Input
                id="currentStock"
                value={newItem.currentStock}
                onChange={(e) => setNewItem({ ...newItem, currentStock: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="minStock">Min Stock</Label>
              <Input
                id="minStock"
                value={newItem.minStock}
                onChange={(e) => setNewItem({ ...newItem, minStock: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="maxStock">Max Stock</Label>
              <Input
                id="maxStock"
                value={newItem.maxStock}
                onChange={(e) => setNewItem({ ...newItem, maxStock: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="unit">Unit</Label>
              <Input
                id="unit"
                value={newItem.unit}
                onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={newItem.location}
                onChange={(e) => setNewItem({ ...newItem, location: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                value={newItem.supplier}
                onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="cost">Cost</Label>
              <Input
                id="cost"
                value={newItem.cost}
                onChange={(e) => setNewItem({ ...newItem, cost: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="expiryDate">Expiry Date</Label>
              <Input
                id="expiryDate"
                value={newItem.expiryDate}
                onChange={(e) => setNewItem({ ...newItem, expiryDate: e.target.value })}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowAddItemDialog(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleAddItem}>
              Add Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restock Dialog */}
      <Dialog open={showRestockDialog} onOpenChange={setShowRestockDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Restock Item</DialogTitle>
            <DialogDescription>
              Enter the details of the item to restock.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="restockItem">Item</Label>
              <Select
                value={restockItem}
                onValueChange={(value) => setRestockItem(value)}
                className="col-span-3"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an item">
                    {restockItem}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {inventoryItems.map(item => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="restockQuantity">Quantity</Label>
              <Input
                id="restockQuantity"
                value={restockQuantity}
                onChange={(e) => setRestockQuantity(e.target.value)}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowRestockDialog(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleRestock}>
              Restock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alerts Dialog */}
      <Dialog open={showAlertsDialog} onOpenChange={setShowAlertsDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Review Alerts</DialogTitle>
            <DialogDescription>
              Review and manage inventory alerts.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="alertItem">Item</Label>
              <Select
                value={restockItem}
                onValueChange={(value) => setRestockItem(value)}
                className="col-span-3"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an item">
                    {restockItem}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {inventoryItems.map(item => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowAlertsDialog(false)}>
              Cancel
            </Button>
            <Button type="button">
              Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Generate Report</DialogTitle>
            <DialogDescription>
              Generate a report based on the selected criteria.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="reportType">Report Type</Label>
              <Select
                value={reportType}
                onValueChange={(value) => setReportType(value)}
                className="col-span-3"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a report type">
                    {reportType}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inventory">Inventory Summary</SelectItem>
                  <SelectItem value="trends">Trends Analysis</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="reportPeriod">Period</Label>
              <Select
                value={reportPeriod}
                onValueChange={(value) => setReportPeriod(value)}
                className="col-span-3"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a period">
                    {reportPeriod}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowReportDialog(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleGenerateReport}>
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}