import { useState } from 'react';
import {
  Truck,
  Package,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Search,
  Filter,
  TrendingDown,
  RefreshCw,
  Download,
  Eye,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { Progress } from '@/app/components/ui/progress';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/app/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/app/components/ui/table';
import {
  ambulances,
  ambulanceInventories,
  dispatchRecords,
} from '@/app/utils/mockData';
import { format } from 'date-fns';

export function AmbulanceInventory() {
  const [selectedAmbulance, setSelectedAmbulance] = useState('AMB001');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'valid' | 'expiring_soon' | 'expired'>('all');
  
  // Get selected ambulance details
  const ambulance = ambulances.find(a => a.id === selectedAmbulance);
  const inventory = ambulanceInventories.find(inv => inv.ambulanceId === selectedAmbulance);
  const dispatchHistory = dispatchRecords
    .filter(d => d.destinationId === selectedAmbulance)
    .sort((a, b) => new Date(b.dispatchedAt).getTime() - new Date(a.dispatchedAt).getTime());
  
  // Calculate statistics
  const totalItems = inventory?.items?.length || 0;
  const totalQuantity = inventory?.items?.reduce((sum, item) => sum + item.totalQuantity, 0) || 0;
  const expiringItems = inventory?.items?.filter(item => 
    item.batches.some(b => b.status === 'expiring_soon')
  ).length || 0;
  const expiredItems = inventory?.items?.filter(item => 
    item.batches.some(b => b.status === 'expired')
  ).length || 0;
  
  // Get status color
  const getStatusColor = (status: 'valid' | 'expiring_soon' | 'expired') => {
    switch (status) {
      case 'valid':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'expiring_soon':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'expired':
        return 'bg-red-100 text-red-800 border-red-300';
    }
  };
  
  // Filter items
  const filteredItems = inventory?.items?.filter(item => {
    const matchesSearch = item.itemName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || item.batches.some(b => b.status === filterStatus);
    return matchesSearch && matchesFilter;
  }) || [];
  
  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ambulance Inventory</h1>
          <p className="text-gray-600 mt-1">View and manage inventory assigned to ambulances</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>
      
      {/* Ambulance Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Select Ambulance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {ambulances.map((amb) => {
              const ambInventory = ambulanceInventories.find(inv => inv.ambulanceId === amb.id);
              const hasExpiring = ambInventory?.items.some(item => 
                item.batches.some(b => b.status === 'expiring_soon')
              );
              const hasExpired = ambInventory?.items.some(item => 
                item.batches.some(b => b.status === 'expired')
              );
              
              return (
                <button
                  key={amb.id}
                  onClick={() => setSelectedAmbulance(amb.id)}
                  className={`p-4 border-2 rounded-lg text-left transition-all relative ${
                    selectedAmbulance === amb.id
                      ? 'border-red-600 bg-red-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {(hasExpiring || hasExpired) && (
                    <div className="absolute -top-2 -right-2">
                      <Badge variant={hasExpired ? 'destructive' : 'default'} className="h-6 w-6 p-0 flex items-center justify-center rounded-full">
                        !
                      </Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <Truck className="h-5 w-5 text-red-600" />
                    <span className="font-bold">{amb.callSign}</span>
                  </div>
                  <div className="text-xs text-gray-600">
                    <div>{amb.base}</div>
                    <div className="mt-1">
                      <Badge
                        variant={amb.status === 'available' ? 'secondary' : 'default'}
                        className="text-xs"
                      >
                        {amb.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Total Items</CardTitle>
              <Package className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{totalItems}</div>
            <p className="text-xs text-gray-500 mt-1">Active inventory items</p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-green-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Total Units</CardTitle>
              <Package className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{totalQuantity}</div>
            <p className="text-xs text-gray-500 mt-1">Units on ambulance</p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Expiring Soon</CardTitle>
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{expiringItems}</div>
            <p className="text-xs text-gray-500 mt-1">Within 60 days</p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-red-600">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Expired</CardTitle>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{expiredItems}</div>
            <p className="text-xs text-gray-500 mt-1">Requires removal</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Expiry Alerts */}
      {(expiringItems > 0 || expiredItems > 0) && (
        <Alert className={expiredItems > 0 ? "border-red-300 bg-red-50" : "border-amber-300 bg-amber-50"}>
          <AlertTriangle className={`h-4 w-4 ${expiredItems > 0 ? 'text-red-600' : 'text-amber-600'}`} />
          <AlertTitle className={expiredItems > 0 ? 'text-red-900' : 'text-amber-900'}>
            {expiredItems > 0 ? 'Critical: Expired Items Detected' : 'Warning: Items Expiring Soon'}
          </AlertTitle>
          <AlertDescription className={expiredItems > 0 ? 'text-red-800' : 'text-amber-800'}>
            {expiredItems > 0 && (
              <p className="mb-2">
                <strong>{expiredItems} item(s)</strong> have expired and must be removed from the ambulance immediately for patient safety.
              </p>
            )}
            {expiringItems > 0 && (
              <p>
                <strong>{expiringItems} item(s)</strong> are expiring within 60 days. Plan for replacement during next restocking.
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}
      
      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-red-600" />
                Current Inventory - {ambulance?.callSign}
              </CardTitle>
              <CardDescription>
                Last updated: {inventory?.lastUpdated ? format(new Date(inventory.lastUpdated), 'MMM dd, yyyy HH:mm') : 'N/A'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="valid">Valid</SelectItem>
                <SelectItem value="expiring_soon">Expiring Soon</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-4">
            {filteredItems.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No inventory items found</p>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div key={item.itemId} className="border rounded-lg overflow-hidden">
                  <div className="p-4 bg-gray-50 border-b">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg">{item.itemName}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <Badge variant="secondary">{item.category}</Badge>
                          <span className="text-sm text-gray-600">
                            Total: {item.totalQuantity} units
                          </span>
                          <span className="text-sm text-gray-600">
                            {item.batches.length} batch(es)
                          </span>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-2" />
                        Details
                      </Button>
                    </div>
                  </div>
                  
                  {/* Batch Details */}
                  <div className="divide-y">
                    {item.batches.map((batch) => {
                      const progress = Math.max(0, Math.min(100, (batch.daysUntilExpiry / 365) * 100));
                      
                      return (
                        <div key={batch.batchId} className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="font-medium">Batch: {batch.batchNumber}</span>
                                <Badge className={getStatusColor(batch.status)}>
                                  {batch.status === 'valid' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                  {batch.status === 'expiring_soon' && <AlertTriangle className="h-3 w-3 mr-1" />}
                                  {batch.status === 'expired' && <AlertTriangle className="h-3 w-3 mr-1" />}
                                  {batch.status.replace('_', ' ')}
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-3 gap-4 text-sm">
                                <div>
                                  <span className="text-gray-500">Quantity</span>
                                  <div className="font-medium">{batch.quantity} units</div>
                                </div>
                                <div>
                                  <span className="text-gray-500">Expiry Date</span>
                                  <div className={`font-medium ${
                                    batch.daysUntilExpiry < 30 ? 'text-red-600' :
                                    batch.daysUntilExpiry < 60 ? 'text-amber-600' :
                                    'text-green-600'
                                  }`}>
                                    {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                  </div>
                                </div>
                                <div>
                                  <span className="text-gray-500">Days Remaining</span>
                                  <div className={`font-medium flex items-center gap-1 ${
                                    batch.daysUntilExpiry < 30 ? 'text-red-600' :
                                    batch.daysUntilExpiry < 60 ? 'text-amber-600' :
                                    'text-green-600'
                                  }`}>
                                    <Clock className="h-3 w-3" />
                                    {batch.daysUntilExpiry < 0
                                      ? `Expired ${Math.abs(batch.daysUntilExpiry)}d ago`
                                      : `${batch.daysUntilExpiry} days`}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Expiry Progress Bar */}
                          <div>
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-gray-600">Time to Expiry</span>
                              <span className={`font-medium ${
                                batch.daysUntilExpiry < 30 ? 'text-red-600' :
                                batch.daysUntilExpiry < 60 ? 'text-amber-600' :
                                'text-green-600'
                              }`}>
                                {progress.toFixed(0)}%
                              </span>
                            </div>
                            <Progress
                              value={progress}
                              className={`h-2 ${
                                batch.daysUntilExpiry < 30 ? '[&>div]:bg-red-600' :
                                batch.daysUntilExpiry < 60 ? '[&>div]:bg-amber-500' :
                                '[&>div]:bg-green-600'
                              }`}
                            />
                          </div>
                          
                          {batch.status === 'expired' && (
                            <Alert className="mt-3 border-red-300 bg-red-50">
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                              <AlertDescription className="text-red-800 text-sm">
                                <strong>Action Required:</strong> This batch has expired and must be removed from the ambulance immediately.
                              </AlertDescription>
                            </Alert>
                          )}
                          
                          {batch.status === 'expiring_soon' && (
                            <Alert className="mt-3 border-amber-300 bg-amber-50">
                              <AlertTriangle className="h-4 w-4 text-amber-600" />
                              <AlertDescription className="text-amber-800 text-sm">
                                <strong>Notice:</strong> This batch is expiring soon. Plan for replacement during next restocking cycle.
                              </AlertDescription>
                            </Alert>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Dispatch History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-blue-600" />
            Recent Dispatch History
          </CardTitle>
          <CardDescription>Last 10 dispatches to this ambulance</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>Dispatched By</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dispatchHistory.slice(0, 10).map((dispatch) => (
                <TableRow key={dispatch.id}>
                  <TableCell className="font-medium">
                    {format(new Date(dispatch.dispatchedAt), 'MMM dd, yyyy HH:mm')}
                  </TableCell>
                  <TableCell>{dispatch.itemName}</TableCell>
                  <TableCell>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                      {dispatch.batchNumber}
                    </code>
                  </TableCell>
                  <TableCell>{dispatch.quantity}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      {format(new Date(dispatch.expiryDate), 'MMM dd, yyyy')}
                    </div>
                  </TableCell>
                  <TableCell>{dispatch.dispatchedBy}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        dispatch.status === 'completed' ? 'secondary' :
                        dispatch.status === 'pending' ? 'default' :
                        'outline'
                      }
                    >
                      {dispatch.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {dispatchHistory.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No dispatch history found</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
