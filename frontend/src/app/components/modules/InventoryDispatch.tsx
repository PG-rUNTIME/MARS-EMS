import { useState } from 'react';
import {
  Truck,
  Package,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  User,
  Calendar,
  AlertCircle,
  Info,
  ArrowRight,
  Search,
  Filter,
  Users,
  Phone,
  Building2,
  Plus,
  Minus,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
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
import { Progress } from '@/app/components/ui/progress';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/app/components/ui/alert';
import { EventSelector } from '@/app/components/modules/inventory/EventSelector';
import {
  inventoryItems,
  inventoryBatches,
  ambulances,
  baseLocations,
  events,
  type InventoryBatch,
  type Event,
} from '@/app/utils/mockData';
import { format } from 'date-fns';

interface SelectedBatch extends InventoryBatch {
  dispatchQuantity: number;
}

interface SelectedItemWithBatches {
  itemId: string;
  requestedQuantity: number;
  batches: SelectedBatch[];
}

export function InventoryDispatch() {
  const [step, setStep] = useState<'type' | 'destination' | 'items' | 'confirm'>('type');
  
  // Form state
  const [dispatchType, setDispatchType] = useState<'ambulance' | 'base' | 'event'>('ambulance');
  const [selectedAmbulance, setSelectedAmbulance] = useState('');
  const [selectedBase, setSelectedBase] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedItems, setSelectedItems] = useState<SelectedItemWithBatches[]>([]);
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  
  // Search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  
  // Calculate days until expiry
  const getDaysUntilExpiry = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diff = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };
  
  // Get batch status with expiry awareness
  const getBatchStatus = (expiryDate: string): 'valid' | 'expiring_soon' | 'expired' => {
    const days = getDaysUntilExpiry(expiryDate);
    if (days < 0) return 'expired';
    if (days <= 60) return 'expiring_soon';
    return 'valid';
  };
  
  // Get color for batch status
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
  
  // FEFO sorting - First Expiry First Out
  const sortBatchesByFEFO = (batches: InventoryBatch[]) => {
    return [...batches].sort((a, b) => {
      const daysA = getDaysUntilExpiry(a.expiryDate);
      const daysB = getDaysUntilExpiry(b.expiryDate);
      return daysA - daysB;
    });
  };
  
  // Get available batches for selected item
  const getAvailableBatches = (itemId: string) => {
    const batches = inventoryBatches.filter(
      batch => batch.itemId === itemId && batch.location !== 'ambulance'
    );
    return sortBatchesByFEFO(batches);
  };
  
  // Handle batch selection
  const handleBatchSelect = (batch: InventoryBatch, quantity: number) => {
    const existingItem = selectedItems.find(i => i.itemId === batch.itemId);
    const existingBatch = existingItem?.batches.find(b => b.id === batch.id);
    
    if (quantity <= 0) {
      // Remove batch if quantity is 0 or negative
      if (existingItem) {
        setSelectedItems(
          selectedItems.map(i =>
            i.itemId === batch.itemId ? { ...i, batches: i.batches.filter(b => b.id !== batch.id) } : i
          )
        );
      }
      return;
    }
    
    if (existingBatch) {
      // Update existing batch quantity
      setSelectedItems(
        selectedItems.map(i =>
          i.itemId === batch.itemId ? { ...i, batches: i.batches.map(b =>
            b.id === batch.id ? { ...b, dispatchQuantity: quantity } : b
          ) } : i
        )
      );
    } else {
      // Add new batch to selection
      if (existingItem) {
        setSelectedItems(
          selectedItems.map(i =>
            i.itemId === batch.itemId ? { ...i, batches: [...i.batches, { ...batch, dispatchQuantity: quantity }] } : i
          )
        );
      } else {
        setSelectedItems([...selectedItems, { itemId: batch.itemId, requestedQuantity: quantity, batches: [{ ...batch, dispatchQuantity: quantity }] }]);
      }
    }
  };
  
  // Remove batch from selection
  const removeBatch = (batchId: string) => {
    setSelectedItems(
      selectedItems.map(i =>
        i.batches.some(b => b.id === batchId) ? { ...i, batches: i.batches.filter(b => b.id !== batchId) } : i
      )
    );
  };
  
  // Calculate total dispatch quantity
  const getTotalDispatchQuantity = () => {
    return selectedItems.reduce((sum, item) => sum + item.batches.reduce((bSum, batch) => bSum + batch.dispatchQuantity, 0), 0);
  };
  
  // Handle dispatch confirmation
  const handleConfirmDispatch = () => {
    const ambulance = ambulances.find(a => a.id === selectedAmbulance);
    const items = selectedItems.map(item => ({
      itemId: item.itemId,
      batches: item.batches.map(batch => ({
        batchNumber: batch.batchNumber,
        quantity: batch.dispatchQuantity,
        expiryDate: batch.expiryDate,
      })),
    }));
    
    console.log('Dispatching inventory:', {
      dispatchType,
      destination: ambulance?.callSign,
      items: items.map(item => ({
        itemId: item.itemId,
        batches: item.batches.map(batch => ({
          batchNumber: batch.batchNumber,
          quantity: batch.quantity,
          expiryDate: batch.expiryDate,
        })),
      })),
      totalQuantity: getTotalDispatchQuantity(),
      notes: dispatchNotes,
      timestamp: new Date().toISOString(),
    });
    
    setShowConfirmDialog(false);
    // Reset form
    setStep('type');
    setSelectedAmbulance('');
    setSelectedBase('');
    setSelectedItems([]);
    setDispatchNotes('');
    setOverrideReason('');
  };
  
  // Get selected item details
  const selectedItemDetails = inventoryItems.find(i => i.id === selectedItems[0]?.itemId);
  const selectedAmbulanceDetails = ambulances.find(a => a.id === selectedAmbulance);
  const selectedBaseDetails = baseLocations.find(b => b.id === selectedBase);
  
  // Check if there are any expiring batches in selection
  const hasExpiringBatches = selectedItems.some(
    item => item.batches.some(
      b => getBatchStatus(b.expiryDate) === 'expiring_soon'
    )
  );
  const hasExpiredBatches = selectedItems.some(
    item => item.batches.some(
      b => getBatchStatus(b.expiryDate) === 'expired'
    )
  );
  
  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Dispatch</h1>
          <p className="text-gray-600 mt-1">Expiry-aware batch dispatch to ambulances, bases, and events</p>
        </div>
        <Button variant="outline" onClick={() => {
          setStep('type');
          setSelectedAmbulance('');
          setSelectedBase('');
          setSelectedItems([]);
          setDispatchNotes('');
        }}>
          Reset Form
        </Button>
      </div>
      
      {/* Progress Steps */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            {['Type', 'Destination', 'Items', 'Confirm'].map((label, idx) => {
              const stepValue = ['type', 'destination', 'items', 'confirm'][idx];
              const isActive = step === stepValue;
              const isCompleted = 
                (stepValue === 'type' && ['destination', 'items', 'confirm'].includes(step)) ||
                (stepValue === 'destination' && ['items', 'confirm'].includes(step)) ||
                (stepValue === 'items' && step === 'confirm');
              
              return (
                <div key={stepValue} className="flex items-center flex-1">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                        isActive
                          ? 'bg-red-600 text-white'
                          : isCompleted
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : idx + 1}
                    </div>
                    <span className={`text-sm mt-2 ${isActive ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                      {label}
                    </span>
                  </div>
                  {idx < 3 && (
                    <div className={`h-0.5 flex-1 ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
      
      {/* Step 1: Dispatch Type */}
      {step === 'type' && (
        <Card>
          <CardHeader>
            <CardTitle>Select Dispatch Type</CardTitle>
            <CardDescription>Choose the destination type for this inventory dispatch</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => {
                  setDispatchType('ambulance');
                  setStep('destination');
                }}
                className={`p-6 border-2 rounded-lg transition-all ${
                  dispatchType === 'ambulance'
                    ? 'border-red-600 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Truck className="h-12 w-12 mx-auto mb-3 text-red-600" />
                <h3 className="font-bold text-lg mb-2">Ambulance</h3>
                <p className="text-sm text-gray-600">Dispatch inventory to active ambulances</p>
              </button>
              
              <button
                onClick={() => {
                  setDispatchType('base');
                  setStep('destination');
                }}
                className={`p-6 border-2 rounded-lg transition-all ${
                  dispatchType === 'base'
                    ? 'border-red-600 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <MapPin className="h-12 w-12 mx-auto mb-3 text-blue-600" />
                <h3 className="font-bold text-lg mb-2">Base</h3>
                <p className="text-sm text-gray-600">Transfer inventory between bases</p>
              </button>
              
              <button
                onClick={() => {
                  setDispatchType('event');
                  setStep('destination');
                }}
                className={`p-6 border-2 rounded-lg transition-all ${
                  dispatchType === 'event'
                    ? 'border-red-600 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Calendar className="h-12 w-12 mx-auto mb-3 text-amber-600" />
                <h3 className="font-bold text-lg mb-2">Event</h3>
                <p className="text-sm text-gray-600">Supply inventory for special events</p>
              </button>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Step 2: Select Destination (Ambulance) */}
      {step === 'destination' && dispatchType === 'ambulance' && (
        <Card>
          <CardHeader>
            <CardTitle>Select Destination Ambulance</CardTitle>
            <CardDescription>Choose the ambulance to receive this inventory</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search ambulances..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ambulances
                  .filter(amb =>
                    amb.callSign.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    amb.base.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map((ambulance) => (
                    <button
                      key={ambulance.id}
                      onClick={() => {
                        setSelectedAmbulance(ambulance.id);
                        setStep('items');
                      }}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        selectedAmbulance === ambulance.id
                          ? 'border-red-600 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-bold text-lg">{ambulance.callSign}</h3>
                            <Badge
                              variant={
                                ambulance.status === 'available'
                                  ? 'secondary'
                                  : ambulance.status === 'out_of_service'
                                  ? 'destructive'
                                  : 'default'
                              }
                            >
                              {ambulance.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3 w-3" />
                              <span>{ambulance.base}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Package className="h-3 w-3" />
                              <span>{ambulance.type}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
              
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep('type')}>
                  Back
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Step 2: Select Destination (Base) */}
      {step === 'destination' && dispatchType === 'base' && (
        <Card>
          <CardHeader>
            <CardTitle>Select Destination Base</CardTitle>
            <CardDescription>Choose the base location to receive this inventory</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search bases..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {baseLocations
                  .filter(base =>
                    base.status === 'active' && (
                      base.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      base.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      base.code.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                  )
                  .map((base) => (
                    <button
                      key={base.id}
                      onClick={() => {
                        setSelectedBase(base.id);
                        setStep('items');
                      }}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        selectedBase === base.id
                          ? 'border-red-600 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-bold text-lg">{base.name}</h3>
                            <Badge variant="outline" className="text-xs">
                              {base.code}
                            </Badge>
                            <Badge className={
                              base.type === 'central' ? 'bg-red-100 text-red-800 border-red-300' :
                              base.type === 'regional' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                              'bg-green-100 text-green-800 border-green-300'
                            }>
                              {base.type}
                            </Badge>
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3 w-3" />
                              <span>{base.city}, {base.region}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Building2 className="h-3 w-3" />
                              <span>Capacity: {base.capacity} units</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <User className="h-3 w-3" />
                              <span>Manager: {base.manager}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
              
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep('type')}>
                  Back
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Step 2: Select Event (Event dispatch) */}
      {step === 'destination' && dispatchType === 'event' && (
        <EventSelector 
          onSelectEvent={(event) => {
            setSelectedEvent(event);
            setStep('items');
          }}
          onBack={() => setStep('type')}
          selectedEvent={selectedEvent}
        />
      )}
      
      {/* Step 3: Select Items & Batches */}
      {step === 'items' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Item Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* Selected Items Summary */}
            {selectedItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Selected Items</CardTitle>
                  <CardDescription>Specify quantities and select batches for each item</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {selectedItems.map((selectedItem) => {
                    const item = inventoryItems.find(i => i.id === selectedItem.itemId);
                    if (!item) return null;
                    
                    const itemBatches = inventoryBatches.filter(b => b.itemId === item.id);
                    const totalAvailable = itemBatches.reduce((sum, b) => sum + b.quantity, 0);
                    const allocatedQuantity = selectedItem.batches.reduce((sum, b) => sum + b.dispatchQuantity, 0);
                    
                    return (
                      <div key={item.id} className="p-4 border-2 border-red-200 bg-red-50 rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-bold">{item.name}</h3>
                              <Badge variant="secondary">{item.category}</Badge>
                              <Badge variant="outline" className="text-xs">
                                SKU: {item.sku}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span>Available: {totalAvailable} {item.unit}</span>
                              <span>•</span>
                              <span>{itemBatches.length} batch(es)</span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedItems(selectedItems.filter(i => i.itemId !== item.id));
                            }}
                            className="text-red-600 hover:text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="flex items-center gap-4 p-3 bg-white rounded border border-red-200">
                          <div className="flex-1">
                            <Label htmlFor={`qty-${item.id}`} className="text-sm font-medium">
                              Requested Quantity
                            </Label>
                            <div className="flex items-center gap-2 mt-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const newQty = Math.max(0, selectedItem.requestedQuantity - 1);
                                  setSelectedItems(selectedItems.map(i =>
                                    i.itemId === item.id ? { ...i, requestedQuantity: newQty } : i
                                  ));
                                }}
                                disabled={selectedItem.requestedQuantity <= 0}
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <Input
                                id={`qty-${item.id}`}
                                type="number"
                                min="0"
                                max={totalAvailable}
                                value={selectedItem.requestedQuantity}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value) || 0;
                                  setSelectedItems(selectedItems.map(i =>
                                    i.itemId === item.id ? { ...i, requestedQuantity: Math.min(value, totalAvailable) } : i
                                  ));
                                }}
                                className="w-24 text-center"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const newQty = Math.min(totalAvailable, selectedItem.requestedQuantity + 1);
                                  setSelectedItems(selectedItems.map(i =>
                                    i.itemId === item.id ? { ...i, requestedQuantity: newQty } : i
                                  ));
                                }}
                                disabled={selectedItem.requestedQuantity >= totalAvailable}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                              <span className="text-sm text-gray-500">/ {totalAvailable} {item.unit}</span>
                            </div>
                          </div>
                          
                          <div className="border-l pl-4">
                            <Label className="text-sm font-medium">
                              Allocated
                            </Label>
                            <div className={`text-2xl font-bold mt-1 ${
                              allocatedQuantity === selectedItem.requestedQuantity
                                ? 'text-green-600'
                                : allocatedQuantity > selectedItem.requestedQuantity
                                ? 'text-red-600'
                                : 'text-amber-600'
                            }`}>
                              {allocatedQuantity}
                            </div>
                            {allocatedQuantity !== selectedItem.requestedQuantity && selectedItem.requestedQuantity > 0 && (
                              <p className="text-xs text-red-600 mt-1">
                                {allocatedQuantity < selectedItem.requestedQuantity ? 'Select batches below' : 'Over-allocated!'}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        {/* Batch Selection for this item */}
                        {selectedItem.requestedQuantity > 0 && (
                          <div className="mt-4 space-y-2">
                            <Label className="text-sm font-medium">Select Batches (FEFO Sorted)</Label>
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                              {getAvailableBatches(item.id).map((batch) => {
                                const status = getBatchStatus(batch.expiryDate);
                                const daysUntilExpiry = getDaysUntilExpiry(batch.expiryDate);
                                const isExpired = status === 'expired';
                                const isSelected = selectedItem.batches.some(b => b.id === batch.id);
                                const selectedBatch = selectedItem.batches.find(b => b.id === batch.id);
                                
                                return (
                                  <div
                                    key={batch.id}
                                    className={`p-3 border rounded text-sm ${
                                      isExpired
                                        ? 'border-red-300 bg-red-50 opacity-50'
                                        : isSelected
                                        ? 'border-green-300 bg-green-50'
                                        : 'border-gray-200 bg-white'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-3">
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className="font-medium">{batch.batchNumber}</span>
                                          <Badge className={`${getStatusColor(status)} text-xs`}>
                                            {status.replace('_', ' ')}
                                          </Badge>
                                        </div>
                                        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-gray-600">
                                          <span>Available: {batch.quantity}</span>
                                          <span className={
                                            daysUntilExpiry < 30 ? 'text-red-600 font-medium' :
                                            daysUntilExpiry < 60 ? 'text-amber-600 font-medium' :
                                            'text-gray-600'
                                          }>
                                            {daysUntilExpiry < 0
                                              ? `Expired ${Math.abs(daysUntilExpiry)}d ago`
                                              : `${daysUntilExpiry} days left`}
                                          </span>
                                          <span>Lot: {batch.lotNumber}</span>
                                          <span>Exp: {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}</span>
                                        </div>
                                      </div>
                                      
                                      {!isExpired && (
                                        <div className="flex items-center gap-2">
                                          <Input
                                            type="number"
                                            min="0"
                                            max={batch.quantity}
                                            value={selectedBatch?.dispatchQuantity || ''}
                                            onChange={(e) => {
                                              const value = e.target.value;
                                              if (value === '') {
                                                removeBatch(batch.id);
                                              } else {
                                                const qty = parseInt(value);
                                                if (!isNaN(qty) && qty >= 0 && qty <= batch.quantity) {
                                                  handleBatchSelect(batch, qty);
                                                }
                                              }
                                            }}
                                            onBlur={(e) => {
                                              const qty = parseInt(e.target.value) || 0;
                                              if (qty === 0) {
                                                removeBatch(batch.id);
                                              }
                                            }}
                                            className="w-20 h-8 text-sm"
                                            placeholder="0"
                                          />
                                          {isSelected && (
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => removeBatch(batch.id)}
                                              className="h-8 w-8 p-0 text-red-600"
                                            >
                                              <XCircle className="h-4 w-4" />
                                            </Button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}
            
            {/* Add Items */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Add Items to Dispatch</CardTitle>
                <CardDescription>Search and select items from inventory</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search items..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
                    {inventoryItems
                      .filter(item =>
                        !selectedItems.some(i => i.itemId === item.id) && (
                          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.sku.toLowerCase().includes(searchTerm.toLowerCase())
                        )
                      )
                      .map((item) => {
                        const itemBatches = inventoryBatches.filter(b => b.itemId === item.id);
                        const totalAvailable = itemBatches.reduce((sum, b) => sum + b.quantity, 0);
                        
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setSelectedItems([...selectedItems, { itemId: item.id, requestedQuantity: 0, batches: [] }]);
                              setSearchTerm('');
                            }}
                            className="p-4 border-2 rounded-lg text-left transition-all border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <h3 className="font-bold">{item.name}</h3>
                                  <Badge variant="secondary">{item.category}</Badge>
                                  <Badge variant="outline" className="text-xs">
                                    SKU: {item.sku}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                  <span>Available: {totalAvailable} {item.unit}</span>
                                  <span>•</span>
                                  <span>{itemBatches.length} batch(es)</span>
                                  <span>•</span>
                                  <span>{item.location}</span>
                                </div>
                              </div>
                              <ArrowRight className="h-5 w-5 text-gray-400" />
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Summary Sidebar */}
          <div>
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="text-sm">Dispatch Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs text-gray-600">Total Items</Label>
                  <p className="text-2xl font-bold text-gray-900">{selectedItems.length}</p>
                </div>
                
                <div>
                  <Label className="text-xs text-gray-600">Total Quantity</Label>
                  <p className="text-2xl font-bold text-red-600">{getTotalDispatchQuantity()}</p>
                </div>
                
                <div>
                  <Label className="text-xs text-gray-600 mb-2 block">Item Breakdown</Label>
                  {selectedItems.length === 0 ? (
                    <p className="text-sm text-gray-500">No items selected</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedItems.map(selectedItem => {
                        const item = inventoryItems.find(i => i.id === selectedItem.itemId);
                        const allocatedQuantity = selectedItem.batches.reduce((sum, b) => sum + b.dispatchQuantity, 0);
                        
                        return (
                          <div key={selectedItem.itemId} className="text-sm p-2 bg-gray-50 rounded border">
                            <div className="font-medium truncate">{item?.name || 'Unknown Item'}</div>
                            <div className="text-gray-600 flex justify-between text-xs">
                              <span>Requested: {selectedItem.requestedQuantity}</span>
                              <span className={
                                allocatedQuantity === selectedItem.requestedQuantity && selectedItem.requestedQuantity > 0
                                  ? 'text-green-600 font-medium'
                                  : 'text-amber-600'
                              }>
                                Allocated: {allocatedQuantity}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                
                {hasExpiringBatches && (
                  <Alert className="border-amber-300 bg-amber-50">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <AlertDescription className="text-amber-800 text-xs">
                      Contains batches expiring within 60 days
                    </AlertDescription>
                  </Alert>
                )}
                
                <div className="pt-4 border-t space-y-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setStep('destination')}
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => setStep('confirm')}
                    disabled={selectedItems.length === 0 || getTotalDispatchQuantity() === 0}
                    className="w-full bg-red-600 hover:bg-red-700"
                  >
                    Continue to Review
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
      
      {/* Step 4: Confirmation */}
      {step === 'confirm' && (
        <Card>
          <CardHeader>
            <CardTitle>Confirm Dispatch</CardTitle>
            <CardDescription>Review dispatch details before confirming</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Dispatch Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label className="text-sm font-medium text-gray-700">Destination</Label>
                <div className="mt-2 p-4 bg-gray-50 rounded-lg border">
                  {dispatchType === 'ambulance' && selectedAmbulanceDetails && (
                    <>
                      <div className="flex items-center gap-2 mb-2">
                        <Truck className="h-5 w-5 text-red-600" />
                        <span className="font-bold text-lg">
                          {selectedAmbulanceDetails.callSign}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3 w-3" />
                          <span>{selectedAmbulanceDetails.base}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Package className="h-3 w-3" />
                          <span>{selectedAmbulanceDetails.type}</span>
                        </div>
                      </div>
                    </>
                  )}
                  {dispatchType === 'base' && selectedBaseDetails && (
                    <>
                      <div className="flex items-center gap-2 mb-2">
                        <Building2 className="h-5 w-5 text-blue-600" />
                        <span className="font-bold text-lg">
                          {selectedBaseDetails.name}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3 w-3" />
                          <span>{selectedBaseDetails.city}, {selectedBaseDetails.region}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Package className="h-3 w-3" />
                          <span>Capacity: {selectedBaseDetails.capacity} units</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3" />
                          <span>Manager: {selectedBaseDetails.manager}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Items</Label>
                <div className="mt-2 p-4 bg-gray-50 rounded-lg border">
                  <div className="font-bold text-lg mb-2">{selectedItemDetails?.name}</div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>SKU: {selectedItemDetails?.sku}</div>
                    <div>Category: {selectedItemDetails?.category}</div>
                    <div className="font-medium text-red-600 mt-2">
                      Total: {getTotalDispatchQuantity()} {selectedItemDetails?.unit}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Batch Details */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">Batch Details</Label>
              <div className="space-y-2">
                {selectedItems.map(item => (
                  item.batches.map((batch) => {
                    const status = getBatchStatus(batch.expiryDate);
                    const daysUntilExpiry = getDaysUntilExpiry(batch.expiryDate);
                    
                    return (
                      <div key={batch.id} className="p-4 bg-gray-50 rounded-lg border">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h4 className="font-bold">{batch.batchNumber}</h4>
                              <Badge className={getStatusColor(status)}>{status.replace('_', ' ')}</Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-3 text-sm text-gray-700">
                              <div>
                                <span className="text-gray-500">Lot Number:</span>
                                <div className="font-medium">{batch.lotNumber}</div>
                              </div>
                              <div>
                                <span className="text-gray-500">Quantity:</span>
                                <div className="font-medium">{batch.dispatchQuantity}</div>
                              </div>
                              <div>
                                <span className="text-gray-500">Expiry Date:</span>
                                <div className={`font-medium ${
                                  daysUntilExpiry < 30 ? 'text-red-600' :
                                  daysUntilExpiry < 60 ? 'text-amber-600' :
                                  'text-green-600'
                                }`}>
                                  {format(new Date(batch.expiryDate), 'MMM dd, yyyy')}
                                  <span className="text-xs ml-1">({daysUntilExpiry}d)</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ))}
              </div>
            </div>
            
            {/* Warnings */}
            {hasExpiringBatches && (
              <Alert className="border-amber-300 bg-amber-50">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertTitle className="text-amber-900">Expiry Warning</AlertTitle>
                <AlertDescription className="text-amber-800">
                  One or more batches are expiring within 60 days. Please ensure the ambulance crew is aware of the expiry dates.
                </AlertDescription>
              </Alert>
            )}
            
            {/* Dispatch Notes */}
            <div>
              <Label htmlFor="dispatchNotes">Dispatch Notes (Optional)</Label>
              <Textarea
                id="dispatchNotes"
                value={dispatchNotes}
                onChange={(e) => setDispatchNotes(e.target.value)}
                placeholder="Add any notes or special instructions for this dispatch..."
                className="mt-2"
                rows={3}
              />
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-between pt-4 border-t">
              <Button variant="outline" onClick={() => setStep('items')}>
                Back to Batches
              </Button>
              <Button
                onClick={() => setShowConfirmDialog(true)}
                className="bg-red-600 hover:bg-red-700"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Confirm Dispatch
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Final Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Inventory Dispatch</DialogTitle>
            <DialogDescription>
              This action will dispatch the selected inventory to {
                dispatchType === 'ambulance' ? selectedAmbulanceDetails?.callSign :
                dispatchType === 'base' ? selectedBaseDetails?.name :
                'the event location'
              }. This creates an audit record.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                <div className="flex-1 text-sm">
                  <p className="font-medium text-red-900 mb-1">Patient Safety Confirmation</p>
                  <p className="text-red-800">
                    I confirm that all batch expiry dates have been verified and this dispatch is safe for patient care.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="mt-4 space-y-2 text-sm text-gray-700">
              <div className="flex justify-between">
                <span>Destination:</span>
                <span className="font-medium">{
                  dispatchType === 'ambulance' ? selectedAmbulanceDetails?.callSign :
                  dispatchType === 'base' ? selectedBaseDetails?.name :
                  selectedEvent?.name || 'Unknown Event'
                }</span>
              </div>
              <div className="flex justify-between">
                <span>Total Items:</span>
                <span className="font-medium">{getTotalDispatchQuantity()} {selectedItemDetails?.unit}</span>
              </div>
              <div className="flex justify-between">
                <span>Batches:</span>
                <span className="font-medium">{selectedItems.reduce((sum, item) => sum + item.batches.length, 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Dispatched by:</span>
                <span className="font-medium">Sarah Ncube</span>
              </div>
              <div className="flex justify-between">
                <span>Timestamp:</span>
                <span className="font-medium">{format(new Date(), 'MMM dd, yyyy HH:mm')}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmDispatch} className="bg-red-600 hover:bg-red-700">
              Confirm & Dispatch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
