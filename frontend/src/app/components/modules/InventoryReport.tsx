import { useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  Calendar,
  TrendingUp,
  TrendingDown,
  Package,
  AlertTriangle,
  DollarSign,
  ArrowLeft,
  Filter,
  BarChart3,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Progress } from '@/app/components/ui/progress';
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
} from 'recharts';

interface InventoryReportProps {
  onBack: () => void;
  reportType?: string;
  reportPeriod?: string;
}

export function InventoryReport({ onBack, reportType = 'summary', reportPeriod = 'monthly' }: InventoryReportProps) {
  const [selectedReportType, setSelectedReportType] = useState(reportType);
  const [selectedPeriod, setSelectedPeriod] = useState(reportPeriod);

  // Calculate metrics
  const totalItems = inventoryItems.length;
  const totalValue = inventoryItems.reduce((sum, item) => sum + item.cost * item.currentStock, 0);
  const lowStockItems = inventoryItems.filter(item => item.currentStock < item.minStock);
  const expiringItems = inventoryItems.filter(item => {
    if (!item.expiryDate) return false;
    const expiryDate = new Date(item.expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.floor((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 60 && daysUntilExpiry > 0;
  });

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
      color: '#3b82f6',
    },
    {
      name: 'Medication',
      count: inventoryItems.filter(item => item.category === 'medication').length,
      value: inventoryItems
        .filter(item => item.category === 'medication')
        .reduce((sum, item) => sum + item.cost * item.currentStock, 0),
      color: '#10b981',
    },
    {
      name: 'Consumables',
      count: inventoryItems.filter(item => item.category === 'consumable').length,
      value: inventoryItems
        .filter(item => item.category === 'consumable')
        .reduce((sum, item) => sum + item.cost * item.currentStock, 0),
      color: '#f59e0b',
    },
  ];

  // Stock level distribution
  const stockLevelData = [
    {
      level: 'Low Stock',
      count: inventoryItems.filter(item => item.currentStock < item.minStock).length,
      color: '#ef4444',
    },
    {
      level: 'Medium Stock',
      count: inventoryItems.filter(item => {
        const percentage = (item.currentStock / item.maxStock) * 100;
        return item.currentStock >= item.minStock && percentage < 50;
      }).length,
      color: '#f59e0b',
    },
    {
      level: 'Good Stock',
      count: inventoryItems.filter(item => {
        const percentage = (item.currentStock / item.maxStock) * 100;
        return percentage >= 50;
      }).length,
      color: '#10b981',
    },
  ];

  // Trend data (mock)
  const trendData = [
    { month: 'Jan', value: 45000, dispatched: 12000 },
    { month: 'Feb', value: 52000, dispatched: 15000 },
    { month: 'Mar', value: 48000, dispatched: 13500 },
    { month: 'Apr', value: 61000, dispatched: 18000 },
    { month: 'May', value: 55000, dispatched: 16000 },
    { month: 'Jun', value: 67000, dispatched: 19500 },
  ];

  const getPeriodLabel = () => {
    switch (selectedPeriod) {
      case 'monthly':
        return 'January 2026';
      case 'quarterly':
        return 'Q1 2026';
      case 'yearly':
        return '2026';
      default:
        return '';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    console.log('Exporting report...');
    // Implement export logic (CSV, PDF, etc.)
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inventory Report</h1>
            <p className="text-gray-500 mt-1">
              {selectedReportType === 'summary' ? 'Summary Report' : 'Detailed Report'} - {getPeriodLabel()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button className="bg-red-600 hover:bg-red-700" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Report Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-blue-600" />
            Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Report Type</label>
              <Select value={selectedReportType} onValueChange={setSelectedReportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="summary">Summary Report</SelectItem>
                  <SelectItem value="detailed">Detailed Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Period</label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button className="w-full bg-red-600 hover:bg-red-700">
                <BarChart3 className="h-4 w-4 mr-2" />
                Update Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Total Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalItems}</div>
            <p className="text-xs text-gray-500 mt-1">Active inventory items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${totalValue.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">Current inventory value</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Low Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{lowStockItems.length}</div>
            <p className="text-xs text-gray-500 mt-1">Items below minimum</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Expiring Soon
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{expiringItems.length}</div>
            <p className="text-xs text-gray-500 mt-1">Within 60 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Inventory by Category</CardTitle>
            <CardDescription>Distribution of inventory items by category</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => `${entry.name}: ${entry.count}`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Stock Level Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Stock Level Distribution</CardTitle>
            <CardDescription>Overview of inventory stock levels</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stockLevelData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="level" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Trends */}
      {selectedReportType === 'detailed' && (
        <Card>
          <CardHeader>
            <CardTitle>Inventory Value Trends</CardTitle>
            <CardDescription>6-month inventory value and dispatch trends</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  name="Inventory Value ($)"
                />
                <Line 
                  type="monotone" 
                  dataKey="dispatched" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Dispatched Value ($)"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Category Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Category Breakdown</CardTitle>
          <CardDescription>Detailed breakdown by category</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Item Count</TableHead>
                <TableHead className="text-right">Total Value</TableHead>
                <TableHead className="text-right">Avg. Unit Cost</TableHead>
                <TableHead className="text-right">% of Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categoryData.map((category) => (
                <TableRow key={category.name}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{category.count}</TableCell>
                  <TableCell className="text-right">${category.value.toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    ${category.count > 0 ? (category.value / category.count).toFixed(2) : '0.00'}
                  </TableCell>
                  <TableCell className="text-right">
                    {((category.value / totalValue) * 100).toFixed(1)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detailed Item List (only for detailed reports) */}
      {selectedReportType === 'detailed' && (
        <Card>
          <CardHeader>
            <CardTitle>Detailed Item List</CardTitle>
            <CardDescription>Complete inventory listing with stock levels</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Current Stock</TableHead>
                  <TableHead className="text-right">Min Stock</TableHead>
                  <TableHead className="text-right">Max Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Unit Cost</TableHead>
                  <TableHead className="text-right">Total Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryItems.map((item) => {
                  const percentage = (item.currentStock / item.maxStock) * 100;
                  const status = 
                    item.currentStock < item.minStock 
                      ? { label: 'Low', color: 'bg-red-100 text-red-800' }
                      : percentage < 50
                      ? { label: 'Medium', color: 'bg-amber-100 text-amber-800' }
                      : { label: 'Good', color: 'bg-green-100 text-green-800' };

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {item.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.currentStock} {item.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.minStock} {item.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.maxStock} {item.unit}
                      </TableCell>
                      <TableCell>
                        <Badge className={status.color}>
                          {status.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">${item.cost.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium">
                        ${(item.cost * item.currentStock).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Critical Alerts */}
      {lowStockItems.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="h-5 w-5" />
              Critical Low Stock Alerts
            </CardTitle>
            <CardDescription className="text-red-700">
              Items requiring immediate attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStockItems.map((item) => (
                <div 
                  key={item.id}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-200"
                >
                  <div>
                    <p className="font-medium text-sm text-gray-900">{item.name}</p>
                    <p className="text-xs text-gray-600">
                      Current: {item.currentStock} {item.unit} | 
                      Min Required: {item.minStock} {item.unit} |
                      Shortage: {item.minStock - item.currentStock} {item.unit}
                    </p>
                  </div>
                  <Badge className="bg-red-600 text-white">
                    {Math.round(((item.minStock - item.currentStock) / item.minStock) * 100)}% below
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report Footer */}
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-sm text-gray-500">
            <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
            <p className="mt-1">MARS EMS Management Platform - Inventory Report</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
