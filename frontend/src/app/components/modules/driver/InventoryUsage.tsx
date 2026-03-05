import { useState } from 'react';
import { X, Package, Save, Search, Plus, Minus, AlertCircle } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import type { Incident } from '@/app/utils/mockData';
import { useAppState } from '@/app/contexts/AppStateContext';

interface InventoryUsageProps {
  incident: Incident;
  ambulanceId: string;
  onClose: () => void;
  onSave: () => void;
}

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  batchNumber: string;
  expiryDate: string;
  unit: string;
}

interface UsageItem {
  itemId: string;
  name: string;
  quantity: number;
  unit: string;
  batchNumber: string;
  expiryDate: string;
}

export function InventoryUsage({ 
  incident, 
  ambulanceId, 
  onClose, 
  onSave 
}: InventoryUsageProps) {
  const { logInventoryUsage } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [usedItems, setUsedItems] = useState<UsageItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [itemsError, setItemsError] = useState('');

  // Mock ambulance inventory - in production, this would be fetched from the backend
  const ambulanceInventory: InventoryItem[] = [
    { id: 'INV001', name: 'Oxygen Cylinder (D-Size)', category: 'Gas', currentStock: 2, batchNumber: 'OX2024-A', expiryDate: '2025-12-31', unit: 'cylinder' },
    { id: 'INV002', name: 'IV Cannula 20G', category: 'Medical Equipment', currentStock: 15, batchNumber: 'IV2024-B', expiryDate: '2026-03-15', unit: 'piece' },
    { id: 'INV003', name: 'Normal Saline 500ml', category: 'Fluids', currentStock: 10, batchNumber: 'NS2024-C', expiryDate: '2025-08-20', unit: 'bag' },
    { id: 'INV004', name: 'Paracetamol 500mg', category: 'Medication', currentStock: 50, batchNumber: 'PAR2024-D', expiryDate: '2025-06-30', unit: 'tablet' },
    { id: 'INV005', name: 'Gauze Dressing 10x10cm', category: 'Wound Care', currentStock: 25, batchNumber: 'GZ2024-E', expiryDate: '2026-01-10', unit: 'pack' },
    { id: 'INV006', name: 'Trauma Dressing', category: 'Wound Care', currentStock: 8, batchNumber: 'TD2024-F', expiryDate: '2025-11-25', unit: 'piece' },
    { id: 'INV007', name: 'Adrenaline 1mg/ml', category: 'Medication', currentStock: 5, batchNumber: 'ADR2024-G', expiryDate: '2025-04-15', unit: 'ampoule' },
    { id: 'INV008', name: 'Aspirin 300mg', category: 'Medication', currentStock: 30, batchNumber: 'ASP2024-H', expiryDate: '2025-09-30', unit: 'tablet' },
    { id: 'INV009', name: 'Cervical Collar (Adjustable)', category: 'Immobilization', currentStock: 3, batchNumber: 'CC2024-I', expiryDate: 'N/A', unit: 'piece' },
    { id: 'INV010', name: 'Splint (Arm)', category: 'Immobilization', currentStock: 4, batchNumber: 'SPL2024-J', expiryDate: 'N/A', unit: 'piece' },
    { id: 'INV011', name: 'Nitrile Gloves (Large)', category: 'PPE', currentStock: 100, batchNumber: 'GLV2024-K', expiryDate: '2026-02-28', unit: 'pair' },
    { id: 'INV012', name: 'Face Mask (N95)', category: 'PPE', currentStock: 50, batchNumber: 'MSK2024-L', expiryDate: '2025-10-15', unit: 'piece' },
  ];

  const filteredInventory = ambulanceInventory.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addItem = (item: InventoryItem) => {
    setItemsError('');
    const existingItem = usedItems.find(ui => ui.itemId === item.id);
    
    if (existingItem) {
      setUsedItems(usedItems.map(ui =>
        ui.itemId === item.id
          ? { ...ui, quantity: ui.quantity + 1 }
          : ui
      ));
    } else {
      setUsedItems([...usedItems, {
        itemId: item.id,
        name: item.name,
        quantity: 1,
        unit: item.unit,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate
      }]);
    }
  };

  const updateQuantity = (itemId: string, change: number) => {
    setUsedItems(usedItems.map(item => {
      if (item.itemId === itemId) {
        const newQuantity = Math.max(1, item.quantity + change);
        const availableStock = ambulanceInventory.find(i => i.id === itemId)?.currentStock || 0;
        return { ...item, quantity: Math.min(newQuantity, availableStock) };
      }
      return item;
    }));
  };

  const removeItem = (itemId: string) => {
    setUsedItems(usedItems.filter(item => item.itemId !== itemId));
  };

  const handleSave = () => {
    if (usedItems.length === 0) {
      setItemsError('Please add at least one item before saving');
      return;
    }
    setItemsError('');
    setIsSaving(true);

    // Decrement stock in shared inventory state (A3 fix)
    logInventoryUsage(
      usedItems.map((item) => ({ itemId: item.itemId, quantity: item.quantity }))
    );

    setIsSaving(false);
    onSave();
  };

  const isExpiringSoon = (expiryDate: string) => {
    if (expiryDate === 'N/A') return false;
    const expiry = new Date(expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 90; // 3 months
  };

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      {/* Header */}
      <div className="bg-purple-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">Log Inventory Usage</h1>
            <p className="text-xs opacity-90">{incident.id} • {ambulanceId}</p>
          </div>
          <button onClick={onClose} className="p-2">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 pb-32">
        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900">
              <p className="font-semibold">Record all items used during this incident</p>
              <p className="text-xs mt-1">Stock will be automatically deducted from ambulance inventory</p>
            </div>
          </div>
        </div>

        {/* Item validation error */}
        {itemsError && (
          <p className="text-sm text-red-500 font-medium">{itemsError}</p>
        )}

        {/* Selected Items */}
        {usedItems.length > 0 && (
          <Card className="border-2 border-purple-600">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Items Used ({usedItems.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {usedItems.map((item) => (
                <div key={item.itemId} className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{item.name}</p>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          Batch: {item.batchNumber}
                        </Badge>
                        {item.expiryDate !== 'N/A' && (
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${isExpiringSoon(item.expiryDate) ? 'bg-yellow-100 border-yellow-500' : ''}`}
                          >
                            Exp: {new Date(item.expiryDate).toLocaleDateString()}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(item.itemId)}
                      className="text-red-600 p-1"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.itemId, -1)}
                        className="h-10 w-10 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center active:bg-gray-100"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <div className="text-center min-w-[60px]">
                        <p className="text-xl font-bold">{item.quantity}</p>
                        <p className="text-xs text-gray-600">{item.unit}</p>
                      </div>
                      <button
                        onClick={() => updateQuantity(item.itemId, 1)}
                        className="h-10 w-10 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center active:bg-gray-100"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-600">Available</p>
                      <p className="text-sm font-semibold">
                        {ambulanceInventory.find(i => i.id === item.itemId)?.currentStock} {item.unit}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search inventory..."
            className="pl-10 h-12 text-base"
          />
        </div>

        {/* Ambulance Inventory */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="h-5 w-5 text-purple-600" />
              Ambulance Inventory
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {filteredInventory.length > 0 ? (
              filteredInventory.map((item) => {
                const isUsed = usedItems.some(ui => ui.itemId === item.id);
                const usedQuantity = usedItems.find(ui => ui.itemId === item.id)?.quantity || 0;
                
                return (
                  <button
                    key={item.id}
                    onClick={() => addItem(item)}
                    disabled={item.currentStock === 0 || usedQuantity >= item.currentStock}
                    className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                      isUsed
                        ? 'bg-purple-50 border-purple-600'
                        : 'bg-white border-gray-200 hover:border-purple-300'
                    } ${item.currentStock === 0 || usedQuantity >= item.currentStock ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{item.name}</p>
                        <p className="text-xs text-gray-600">{item.category}</p>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            Batch: {item.batchNumber}
                          </Badge>
                          {item.expiryDate !== 'N/A' && (
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${isExpiringSoon(item.expiryDate) ? 'bg-yellow-100 border-yellow-500' : ''}`}
                            >
                              {isExpiringSoon(item.expiryDate) && '⚠️ '}
                              Exp: {new Date(item.expiryDate).toLocaleDateString()}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right ml-3">
                        <div className={`text-lg font-bold ${
                          item.currentStock === 0 ? 'text-red-600' :
                          item.currentStock <= 5 ? 'text-orange-600' :
                          'text-green-600'
                        }`}>
                          {item.currentStock - usedQuantity}
                        </div>
                        <p className="text-xs text-gray-600">{item.unit}</p>
                        {isUsed && (
                          <Badge className="bg-purple-600 text-white text-xs mt-1">
                            +{usedQuantity}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>No items found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category Quick Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {['All', 'Medication', 'Medical Equipment', 'Wound Care', 'PPE', 'Immobilization'].map((category) => (
            <button
              key={category}
              onClick={() => setSearchQuery(category === 'All' ? '' : category)}
              className={`px-4 py-2 rounded-full border-2 text-sm font-medium whitespace-nowrap ${
                (category === 'All' && !searchQuery) || searchQuery === category
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white border-gray-300'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 space-y-2">
        <div className="bg-gray-50 rounded-lg p-3 mb-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Total Items:</span>
            <span className="font-bold text-lg">{usedItems.length}</span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span className="text-sm text-gray-600">Total Quantity:</span>
            <span className="font-bold text-lg">
              {usedItems.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </div>
        </div>
        
        <Button
          onClick={handleSave}
          disabled={usedItems.length === 0 || isSaving}
          className="w-full h-14 text-base bg-purple-600 hover:bg-purple-700"
        >
          <Save className="mr-2 h-5 w-5" />
          {isSaving ? 'Saving...' : 'Save Inventory Usage'}
        </Button>
        <Button
          onClick={onClose}
          variant="outline"
          className="w-full h-12"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
