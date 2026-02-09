import { useState } from 'react';
import {
  MapPin,
  Building2,
  Plus,
  Edit,
  Trash2,
  Search,
  Phone,
  Mail,
  Users,
  Truck,
  Clock,
  CheckCircle2,
  XCircle,
  UserPlus,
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
import { baseLocations, type BaseLocation } from '@/app/utils/mockData';
import { CrewAssignmentDialog } from '@/app/components/modules/admin/CrewAssignmentDialog';

interface CrewMember {
  id: string;
  name: string;
  role: 'paramedic' | 'emt' | 'driver' | 'supervisor' | 'doctor';
  dutyStatus: 'on_duty' | 'off_duty' | 'on_leave' | 'suspended';
  base: string;
  certificationLevel: string;
  phone: string;
  email: string;
  assignedAmbulance?: string;
  joinDate: string;
}

export function Bases() {
  const [bases, setBases] = useState<BaseLocation[]>(baseLocations);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingBase, setEditingBase] = useState<BaseLocation | null>(null);
  const [deletingBase, setDeletingBase] = useState<BaseLocation | null>(null);
  const [showCrewAssignmentDialog, setShowCrewAssignmentDialog] = useState(false);
  const [selectedBaseForCrew, setSelectedBaseForCrew] = useState<BaseLocation | null>(null);
  
  // Mock crew members data
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([
    {
      id: 'CREW001',
      name: 'Dr. Tendai Chiwenga',
      role: 'doctor',
      dutyStatus: 'on_duty',
      base: 'HRC',
      certificationLevel: 'Advanced Life Support',
      phone: '+263 71 234 5678',
      email: 'tendai.c@marsems.co.zw',
      assignedAmbulance: 'MARS-01',
      joinDate: '2023-01-15',
    },
    {
      id: 'CREW002',
      name: 'Lisa Moyo',
      role: 'emt',
      dutyStatus: 'on_duty',
      base: 'HRC',
      certificationLevel: 'EMT-Basic',
      phone: '+263 71 345 6789',
      email: 'lisa.m@marsems.co.zw',
      assignedAmbulance: 'MARS-01',
      joinDate: '2023-03-20',
    },
    {
      id: 'CREW003',
      name: 'John Dube',
      role: 'paramedic',
      dutyStatus: 'on_duty',
      base: 'AVD',
      certificationLevel: 'Paramedic',
      phone: '+263 71 456 7890',
      email: 'john.d@marsems.co.zw',
      assignedAmbulance: 'MARS-02',
      joinDate: '2022-11-10',
    },
    {
      id: 'CREW004',
      name: 'Sarah Khumalo',
      role: 'emt',
      dutyStatus: 'off_duty',
      base: 'AVD',
      certificationLevel: 'EMT-Intermediate',
      phone: '+263 71 567 8901',
      email: 'sarah.k@marsems.co.zw',
      assignedAmbulance: 'MARS-02',
      joinDate: '2023-05-01',
    },
    {
      id: 'CREW005',
      name: 'James Sithole',
      role: 'paramedic',
      dutyStatus: 'on_duty',
      base: 'HRC',
      certificationLevel: 'Advanced Paramedic',
      phone: '+263 71 678 9012',
      email: 'james.s@marsems.co.zw',
      joinDate: '2021-09-15',
    },
    {
      id: 'CREW006',
      name: 'Grace Tembo',
      role: 'paramedic',
      dutyStatus: 'on_duty',
      base: 'HRC',
      certificationLevel: 'Paramedic',
      phone: '+263 71 789 0123',
      email: 'grace.t@marsems.co.zw',
      joinDate: '2022-06-20',
    },
    {
      id: 'CREW007',
      name: 'Dr. Chipo Mwale',
      role: 'doctor',
      dutyStatus: 'off_duty',
      base: 'EAS',
      certificationLevel: 'Emergency Medicine',
      phone: '+263 71 890 1234',
      email: 'chipo.m@marsems.co.zw',
      joinDate: '2020-03-01',
    },
    {
      id: 'CREW008',
      name: 'Frank Rusike',
      role: 'driver',
      dutyStatus: 'on_duty',
      base: 'EAS',
      certificationLevel: 'Emergency Vehicle Operator',
      phone: '+263 71 901 2345',
      email: 'frank.r@marsems.co.zw',
      joinDate: '2023-02-14',
    },
    {
      id: 'CREW009',
      name: 'Mary Ncube',
      role: 'supervisor',
      dutyStatus: 'on_duty',
      base: 'BYO',
      certificationLevel: 'EMS Supervisor',
      phone: '+263 71 012 3456',
      email: 'mary.n@marsems.co.zw',
      joinDate: '2019-07-01',
    },
    {
      id: 'CREW010',
      name: 'Peter Zulu',
      role: 'emt',
      dutyStatus: 'on_leave',
      base: 'BYO',
      certificationLevel: 'EMT-Advanced',
      phone: '+263 71 123 4567',
      email: 'peter.z@marsems.co.zw',
      joinDate: '2022-10-05',
    },
  ]);
  
  // Form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<'central' | 'regional' | 'satellite'>('regional');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [manager, setManager] = useState('');
  const [capacity, setCapacity] = useState('');
  const [ambulanceCount, setAmbulanceCount] = useState('');
  const [staffCount, setStaffCount] = useState('');
  const [operatingHours, setOperatingHours] = useState('24/7');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  
  const resetForm = () => {
    setName('');
    setCode('');
    setType('regional');
    setAddress('');
    setCity('');
    setRegion('');
    setPhone('');
    setEmail('');
    setManager('');
    setCapacity('');
    setAmbulanceCount('');
    setStaffCount('');
    setOperatingHours('24/7');
    setStatus('active');
    setLat('');
    setLng('');
    setEditingBase(null);
  };
  
  const handleOpenDialog = (base?: BaseLocation) => {
    if (base) {
      setEditingBase(base);
      setName(base.name);
      setCode(base.code);
      setType(base.type);
      setAddress(base.address);
      setCity(base.city);
      setRegion(base.region);
      setPhone(base.phone);
      setEmail(base.email);
      setManager(base.manager);
      setCapacity(base.capacity.toString());
      setAmbulanceCount(base.ambulanceCount.toString());
      setStaffCount(base.staffCount.toString());
      setOperatingHours(base.operatingHours);
      setStatus(base.status);
      setLat(base.coordinates.lat.toString());
      setLng(base.coordinates.lng.toString());
    } else {
      resetForm();
    }
    setShowDialog(true);
  };
  
  const handleSave = () => {
    const baseData: BaseLocation = {
      id: editingBase?.id || `BASE${(bases.length + 1).toString().padStart(3, '0')}`,
      name,
      code,
      type,
      address,
      city,
      region,
      phone,
      email,
      manager,
      capacity: parseInt(capacity) || 0,
      ambulanceCount: parseInt(ambulanceCount) || 0,
      staffCount: parseInt(staffCount) || 0,
      status,
      coordinates: {
        lat: parseFloat(lat) || 0,
        lng: parseFloat(lng) || 0,
      },
      operatingHours,
      createdAt: editingBase?.createdAt || new Date().toISOString(),
    };
    
    if (editingBase) {
      setBases(bases.map(b => b.id === editingBase.id ? baseData : b));
    } else {
      setBases([...bases, baseData]);
    }
    
    setShowDialog(false);
    resetForm();
  };
  
  const handleDelete = () => {
    if (deletingBase) {
      setBases(bases.filter(b => b.id !== deletingBase.id));
      setShowDeleteDialog(false);
      setDeletingBase(null);
    }
  };
  
  const filteredBases = bases.filter(base =>
    base.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    base.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    base.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
    base.region.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'central':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'regional':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'satellite':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const handleOpenCrewAssignment = (base: BaseLocation) => {
    setSelectedBaseForCrew(base);
    setShowCrewAssignmentDialog(true);
  };

  const handleAssignCrew = (crewId: string, baseCode: string) => {
    setCrewMembers(crewMembers.map(crew =>
      crew.id === crewId ? { ...crew, base: baseCode } : crew
    ));
  };

  const handleUnassignCrew = (crewId: string) => {
    setCrewMembers(crewMembers.map(crew =>
      crew.id === crewId ? { ...crew, base: '' } : crew
    ));
  };

  const getCrewCountForBase = (baseCode: string) => {
    return crewMembers.filter(crew => crew.base === baseCode).length;
  };
  
  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Base Locations</h1>
          <p className="text-gray-600 mt-1">Manage EMS base locations across Zimbabwe</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="bg-red-600 hover:bg-red-700">
          <Plus className="h-4 w-4 mr-2" />
          Add Base Location
        </Button>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Bases</p>
                <p className="text-2xl font-bold text-gray-900">{bases.length}</p>
              </div>
              <Building2 className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Bases</p>
                <p className="text-2xl font-bold text-green-600">
                  {bases.filter(b => b.status === 'active').length}
                </p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Ambulances</p>
                <p className="text-2xl font-bold text-blue-600">
                  {bases.reduce((sum, b) => sum + b.ambulanceCount, 0)}
                </p>
              </div>
              <Truck className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Staff</p>
                <p className="text-2xl font-bold text-purple-600">
                  {bases.reduce((sum, b) => sum + b.staffCount, 0)}
                </p>
              </div>
              <Users className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search bases by name, code, city, or region..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Bases List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredBases.map((base) => (
          <Card key={base.id} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-red-100 rounded-lg">
                      <Building2 className="h-6 w-6 text-red-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg">{base.name}</h3>
                        <Badge variant="outline" className="text-xs">
                          {base.code}
                        </Badge>
                        <Badge className={getTypeColor(base.type)}>
                          {base.type}
                        </Badge>
                        {base.status === 'active' ? (
                          <Badge className="bg-green-100 text-green-800 border-green-300">
                            Active
                          </Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-800 border-gray-300">
                            Inactive
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">Managed by {base.manager}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="flex items-start gap-2 text-sm text-gray-700 mb-2">
                        <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                        <div>
                          <div>{base.address}</div>
                          <div>{base.city}, {base.region}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span>{base.phone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span>{base.email}</span>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span>Operating: {base.operatingHours}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700 mb-2">
                        <Truck className="h-4 w-4 text-gray-400" />
                        <span>{base.ambulanceCount} Ambulances</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span>{base.staffCount} Staff Members</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Capacity: {base.capacity} units</span>
                    <span>•</span>
                    <span>Coordinates: {base.coordinates.lat.toFixed(4)}, {base.coordinates.lng.toFixed(4)}</span>
                  </div>
                </div>
                
                <div className="flex gap-2 ml-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenDialog(base)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDeletingBase(base);
                      setShowDeleteDialog(true);
                    }}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenCrewAssignment(base)}
                  >
                    <UserPlus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBase ? 'Edit Base Location' : 'Add New Base Location'}</DialogTitle>
            <DialogDescription>
              {editingBase ? 'Update the base location information below.' : 'Enter the details for the new base location.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Basic Information */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Basic Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Base Name *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Harare Central"
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="code">Base Code *</Label>
                  <Input
                    id="code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g., HRC"
                    maxLength={3}
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="type">Base Type *</Label>
                  <Select value={type} onValueChange={(value: 'central' | 'regional' | 'satellite') => setType(value)}>
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="central">Central</SelectItem>
                      <SelectItem value="regional">Regional</SelectItem>
                      <SelectItem value="satellite">Satellite</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="status">Status *</Label>
                  <Select value={status} onValueChange={(value: 'active' | 'inactive') => setStatus(value)}>
                    <SelectTrigger className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            
            {/* Location Information */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Location Information</h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address"
                    className="mt-1.5"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Harare"
                      className="mt-1.5"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="region">Region/Province *</Label>
                    <Input
                      id="region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="e.g., Harare Province"
                      className="mt-1.5"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="lat">Latitude *</Label>
                    <Input
                      id="lat"
                      type="number"
                      step="any"
                      value={lat}
                      onChange={(e) => setLat(e.target.value)}
                      placeholder="e.g., -17.8292"
                      className="mt-1.5"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="lng">Longitude *</Label>
                    <Input
                      id="lng"
                      type="number"
                      step="any"
                      value={lng}
                      onChange={(e) => setLng(e.target.value)}
                      placeholder="e.g., 31.0522"
                      className="mt-1.5"
                    />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Contact Information */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Contact Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+263 ..."
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="base@marsems.co.zw"
                    className="mt-1.5"
                  />
                </div>
                
                <div className="col-span-2">
                  <Label htmlFor="manager">Base Manager *</Label>
                  <Input
                    id="manager"
                    value={manager}
                    onChange={(e) => setManager(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5"
                  />
                </div>
              </div>
            </div>
            
            {/* Operational Details */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Operational Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="capacity">Storage Capacity *</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    placeholder="Units"
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="ambulanceCount">Ambulance Count *</Label>
                  <Input
                    id="ambulanceCount"
                    type="number"
                    value={ambulanceCount}
                    onChange={(e) => setAmbulanceCount(e.target.value)}
                    placeholder="Number of ambulances"
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="staffCount">Staff Count *</Label>
                  <Input
                    id="staffCount"
                    type="number"
                    value={staffCount}
                    onChange={(e) => setStaffCount(e.target.value)}
                    placeholder="Number of staff"
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="operatingHours">Operating Hours *</Label>
                  <Input
                    id="operatingHours"
                    value={operatingHours}
                    onChange={(e) => setOperatingHours(e.target.value)}
                    placeholder="e.g., 24/7 or 06:00 - 22:00"
                    className="mt-1.5"
                  />
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowDialog(false);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              className="bg-red-600 hover:bg-red-700"
              disabled={!name || !code || !address || !city || !region || !phone || !email || !manager}
            >
              {editingBase ? 'Update Base' : 'Create Base'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Base Location</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {deletingBase?.name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowDeleteDialog(false);
              setDeletingBase(null);
            }}>
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Base
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Crew Assignment Dialog */}
      <CrewAssignmentDialog
        open={showCrewAssignmentDialog}
        onClose={() => setShowCrewAssignmentDialog(false)}
        baseName={selectedBaseForCrew?.name || ''}
        baseCode={selectedBaseForCrew?.code || ''}
        crewMembers={crewMembers}
        allBases={bases.map(b => ({ id: b.id, name: b.name, code: b.code }))}
        onAssignCrew={handleAssignCrew}
        onUnassignCrew={handleUnassignCrew}
      />
    </div>
  );
}