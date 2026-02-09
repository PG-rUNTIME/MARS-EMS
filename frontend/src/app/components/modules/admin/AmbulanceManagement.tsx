import { useState } from 'react';
import {
  Truck,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Wrench,
  Eye,
  Activity,
  MapPin,
  Calendar,
  Clock,
  Gauge,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import { EnrollAmbulanceDialog } from './EnrollAmbulanceDialog';
import { EditAmbulanceDialog } from './EditAmbulanceDialog';
import { SuspendAmbulanceDialog } from './SuspendAmbulanceDialog';
import { DisposeAmbulanceDialog } from './DisposeAmbulanceDialog';
import { InServiceAmbulanceDialog } from './InServiceAmbulanceDialog';
import { AmbulanceDetailsDialog } from './AmbulanceDetailsDialog';
import type { Ambulance, AmbulanceStatus, AmbulanceType } from '@/app/types/ambulance';

export function AmbulanceManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showEnrollDialog, setShowEnrollDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [showDisposeDialog, setShowDisposeDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showInServiceDialog, setShowInServiceDialog] = useState(false);
  const [selectedAmbulance, setSelectedAmbulance] = useState<Ambulance | null>(null);

  const [ambulances, setAmbulances] = useState<Ambulance[]>([
    {
      id: 'AMB-001',
      registrationNumber: 'ZW-MARS-001',
      callSign: 'MARS-01',
      type: 'ALS',
      status: 'active',
      make: 'Mercedes-Benz',
      model: 'Sprinter',
      year: 2022,
      color: 'White with Red Stripe',
      vin: 'WDB9066331N123456',
      fuelType: 'diesel',
      baseLocation: 'Harare Central Base',
      baseId: 'BASE-001',
      crewCapacity: 4,
      patientCapacity: 2,
      equipment: {
        defibrillator: true,
        ventilator: true,
        oxygenSystem: true,
        stretcherSystem: true,
        spineBoard: true,
        traumaKit: true,
        obstetricKit: true,
        pediatricKit: true,
        medications: true,
      },
      mileage: 45230,
      lastServiceDate: '2026-01-05',
      nextServiceDate: '2026-04-05',
      insuranceExpiry: '2026-12-31',
      licenseExpiry: '2026-11-30',
      gpsTrackerId: 'GPS-001',
      serviceRecords: [],
      enrolledDate: '2022-03-15',
      enrolledBy: 'Sarah Moyo',
      totalIncidents: 1453,
      totalKmDriven: 45230,
      notes: 'Primary response unit for critical care',
    },
    {
      id: 'AMB-002',
      registrationNumber: 'ZW-MARS-002',
      callSign: 'MARS-02',
      type: 'BLS',
      status: 'active',
      make: 'Toyota',
      model: 'HiAce',
      year: 2021,
      color: 'White',
      vin: 'JTFSH15P405123789',
      fuelType: 'diesel',
      baseLocation: 'Bulawayo Base',
      baseId: 'BASE-002',
      crewCapacity: 3,
      patientCapacity: 1,
      equipment: {
        defibrillator: true,
        ventilator: false,
        oxygenSystem: true,
        stretcherSystem: true,
        spineBoard: true,
        traumaKit: true,
        obstetricKit: false,
        pediatricKit: true,
        medications: true,
      },
      mileage: 62150,
      lastServiceDate: '2025-12-20',
      nextServiceDate: '2026-03-20',
      insuranceExpiry: '2026-08-15',
      licenseExpiry: '2026-07-20',
      gpsTrackerId: 'GPS-002',
      serviceRecords: [],
      enrolledDate: '2021-06-10',
      enrolledBy: 'Sarah Moyo',
      totalIncidents: 892,
      totalKmDriven: 62150,
    },
    {
      id: 'AMB-003',
      registrationNumber: 'ZW-MARS-003',
      callSign: 'MARS-03',
      type: 'critical-care',
      status: 'in-service',
      make: 'Mercedes-Benz',
      model: 'Sprinter',
      year: 2023,
      color: 'White with Red Stripe',
      vin: 'WDB9066331N789456',
      fuelType: 'diesel',
      baseLocation: 'Harare Central Base',
      baseId: 'BASE-001',
      crewCapacity: 5,
      patientCapacity: 1,
      equipment: {
        defibrillator: true,
        ventilator: true,
        oxygenSystem: true,
        stretcherSystem: true,
        spineBoard: true,
        traumaKit: true,
        obstetricKit: true,
        pediatricKit: true,
        medications: true,
      },
      mileage: 28450,
      lastServiceDate: '2026-01-15',
      nextServiceDate: '2026-01-25',
      insuranceExpiry: '2027-03-20',
      licenseExpiry: '2027-02-15',
      gpsTrackerId: 'GPS-003',
      serviceRecords: [
        {
          id: 'SRV-001',
          type: 'routine-maintenance',
          startDate: '2026-01-15',
          description: 'Scheduled 10,000km service and equipment calibration',
          serviceProvider: 'Mercedes-Benz Service Center',
          status: 'in-progress',
        },
      ],
      enrolledDate: '2023-04-01',
      enrolledBy: 'Sarah Moyo',
      totalIncidents: 456,
      totalKmDriven: 28450,
      notes: 'ICU-equipped mobile unit',
    },
    {
      id: 'AMB-004',
      registrationNumber: 'ZW-MARS-004',
      callSign: 'MARS-04',
      type: 'BLS',
      status: 'suspended',
      make: 'Toyota',
      model: 'HiAce',
      year: 2019,
      color: 'White',
      vin: 'JTFSH15P405987654',
      fuelType: 'diesel',
      baseLocation: 'Mutare Base',
      baseId: 'BASE-003',
      crewCapacity: 3,
      patientCapacity: 1,
      equipment: {
        defibrillator: true,
        ventilator: false,
        oxygenSystem: true,
        stretcherSystem: true,
        spineBoard: true,
        traumaKit: true,
        obstetricKit: false,
        pediatricKit: true,
        medications: true,
      },
      mileage: 125680,
      lastServiceDate: '2025-11-10',
      nextServiceDate: '2026-02-10',
      insuranceExpiry: '2026-09-30',
      licenseExpiry: '2026-08-15',
      gpsTrackerId: 'GPS-004',
      serviceRecords: [],
      enrolledDate: '2019-08-20',
      enrolledBy: 'John Ncube',
      suspendedDate: '2026-01-10',
      suspendedReason: 'Engine failure - pending major repair',
      suspendedBy: 'Sarah Moyo',
      totalIncidents: 2134,
      totalKmDriven: 125680,
    },
    {
      id: 'AMB-005',
      registrationNumber: 'ZW-MARS-005',
      callSign: 'MARS-05',
      type: 'ALS',
      status: 'disposed',
      make: 'Ford',
      model: 'Transit',
      year: 2016,
      color: 'White',
      vin: 'WF0AXXGCBAFX12345',
      fuelType: 'diesel',
      baseLocation: 'Harare Central Base',
      baseId: 'BASE-001',
      crewCapacity: 4,
      patientCapacity: 1,
      equipment: {
        defibrillator: true,
        ventilator: true,
        oxygenSystem: true,
        stretcherSystem: true,
        spineBoard: true,
        traumaKit: true,
        obstetricKit: true,
        pediatricKit: true,
        medications: true,
      },
      mileage: 285400,
      lastServiceDate: '2025-10-01',
      insuranceExpiry: '2025-12-31',
      licenseExpiry: '2025-11-30',
      serviceRecords: [],
      enrolledDate: '2016-02-10',
      enrolledBy: 'Previous Admin',
      disposedDate: '2025-12-15',
      disposedReason: 'End of service life - high mileage and repair costs exceeding value',
      disposedBy: 'Sarah Moyo',
      totalIncidents: 5623,
      totalKmDriven: 285400,
    },
  ]);

  const filteredAmbulances = ambulances.filter(amb => {
    const matchesSearch =
      amb.registrationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      amb.callSign.toLowerCase().includes(searchTerm.toLowerCase()) ||
      amb.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
      amb.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      amb.baseLocation.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' || amb.status === filterStatus;
    const matchesType = filterType === 'all' || amb.type === filterType;

    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusColor = (status: AmbulanceStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'in-service':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'suspended':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'disposed':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusIcon = (status: AmbulanceStatus) => {
    switch (status) {
      case 'active':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'in-service':
        return <Wrench className="h-4 w-4" />;
      case 'suspended':
        return <AlertTriangle className="h-4 w-4" />;
      case 'disposed':
        return <XCircle className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: AmbulanceType) => {
    switch (type) {
      case 'BLS':
        return 'bg-blue-100 text-blue-800';
      case 'ALS':
        return 'bg-purple-100 text-purple-800';
      case 'critical-care':
        return 'bg-red-100 text-red-800';
      case 'neonatal':
        return 'bg-pink-100 text-pink-800';
      case 'rescue':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleEnroll = (ambulanceData: Partial<Ambulance>) => {
    const newAmbulance: Ambulance = {
      id: `AMB-${String(ambulances.length + 1).padStart(3, '0')}`,
      status: 'active',
      enrolledDate: new Date().toISOString(),
      enrolledBy: 'Sarah Moyo',
      serviceRecords: [],
      totalIncidents: 0,
      totalKmDriven: ambulanceData.mileage || 0,
      ...ambulanceData as Ambulance,
    };
    setAmbulances([...ambulances, newAmbulance]);
    setShowEnrollDialog(false);
  };

  const handleUpdate = (ambulanceData: Partial<Ambulance>) => {
    if (!selectedAmbulance) return;
    setAmbulances(ambulances.map(amb =>
      amb.id === selectedAmbulance.id ? { ...amb, ...ambulanceData } : amb
    ));
    setShowEditDialog(false);
    setSelectedAmbulance(null);
  };

  const handleSuspend = (reason: string) => {
    if (!selectedAmbulance) return;
    setAmbulances(ambulances.map(amb =>
      amb.id === selectedAmbulance.id
        ? {
            ...amb,
            status: 'suspended' as const,
            suspendedDate: new Date().toISOString(),
            suspendedReason: reason,
            suspendedBy: 'Sarah Moyo',
          }
        : amb
    ));
    setShowSuspendDialog(false);
    setSelectedAmbulance(null);
  };

  const handleReactivate = (ambId: string) => {
    setAmbulances(ambulances.map(amb =>
      amb.id === ambId
        ? {
            ...amb,
            status: 'active' as const,
            suspendedDate: undefined,
            suspendedReason: undefined,
            suspendedBy: undefined,
          }
        : amb
    ));
  };

  const handleDispose = (reason: string) => {
    if (!selectedAmbulance) return;
    setAmbulances(ambulances.map(amb =>
      amb.id === selectedAmbulance.id
        ? {
            ...amb,
            status: 'disposed' as const,
            disposedDate: new Date().toISOString(),
            disposedReason: reason,
            disposedBy: 'Sarah Moyo',
          }
        : amb
    ));
    setShowDisposeDialog(false);
    setSelectedAmbulance(null);
  };

  const handleInService = (serviceData: {
    type: string;
    description: string;
    serviceProvider: string;
    startDate: string;
    estimatedEndDate?: string;
  }) => {
    if (!selectedAmbulance) return;
    
    const newServiceRecord = {
      id: `SRV-${Date.now()}`,
      type: serviceData.type,
      startDate: serviceData.startDate,
      estimatedEndDate: serviceData.estimatedEndDate,
      description: serviceData.description,
      serviceProvider: serviceData.serviceProvider,
      status: 'in-progress' as const,
    };

    setAmbulances(ambulances.map(amb =>
      amb.id === selectedAmbulance.id
        ? {
            ...amb,
            status: 'in-service' as const,
            serviceRecords: [...(amb.serviceRecords || []), newServiceRecord],
          }
        : amb
    ));
    setShowInServiceDialog(false);
    setSelectedAmbulance(null);
  };

  const handleDelete = (ambId: string) => {
    if (confirm('Are you sure you want to permanently delete this ambulance record? This action cannot be undone.')) {
      setAmbulances(ambulances.filter(amb => amb.id !== ambId));
    }
  };

  const stats = {
    total: ambulances.length,
    active: ambulances.filter(a => a.status === 'active').length,
    inService: ambulances.filter(a => a.status === 'in-service').length,
    suspended: ambulances.filter(a => a.status === 'suspended').length,
    disposed: ambulances.filter(a => a.status === 'disposed').length,
  };

  return (
    <div className="p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Truck className="h-6 w-6" />
            Ambulance Fleet Management
          </h1>
          <p className="text-gray-600 mt-1">Manage ambulance enrollment, status, and maintenance</p>
        </div>
        <Button
          onClick={() => setShowEnrollDialog(true)}
          className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
        >
          <Plus className="h-4 w-4 mr-2" />
          Enroll New Ambulance
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Fleet</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <Truck className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">In Service</p>
                <p className="text-2xl font-bold text-blue-600">{stats.inService}</p>
              </div>
              <Wrench className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Suspended</p>
                <p className="text-2xl font-bold text-orange-600">{stats.suspended}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Disposed</p>
                <p className="text-2xl font-bold text-red-600">{stats.disposed}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search ambulances..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">Status:</span>
              </div>
              <Button
                variant={filterStatus === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('all')}
              >
                All
              </Button>
              <Button
                variant={filterStatus === 'active' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('active')}
              >
                Active
              </Button>
              <Button
                variant={filterStatus === 'in-service' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('in-service')}
              >
                In Service
              </Button>
              <Button
                variant={filterStatus === 'suspended' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('suspended')}
              >
                Suspended
              </Button>
            </div>

            <div className="flex gap-2 flex-wrap">
              <span className="text-sm text-gray-600 self-center">Type:</span>
              <Button
                variant={filterType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('all')}
              >
                All Types
              </Button>
              <Button
                variant={filterType === 'BLS' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('BLS')}
              >
                BLS
              </Button>
              <Button
                variant={filterType === 'ALS' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('ALS')}
              >
                ALS
              </Button>
              <Button
                variant={filterType === 'critical-care' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('critical-care')}
              >
                Critical Care
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ambulance List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredAmbulances.map((ambulance) => (
          <Card key={ambulance.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-red-100 rounded-lg">
                      <Truck className="h-6 w-6 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-bold text-gray-900">{ambulance.callSign}</h3>
                        <Badge variant="outline" className="text-xs">{ambulance.id}</Badge>
                        <Badge className={getStatusColor(ambulance.status)}>
                          {getStatusIcon(ambulance.status)}
                          <span className="ml-1">{ambulance.status}</span>
                        </Badge>
                        <Badge className={getTypeColor(ambulance.type)}>
                          {ambulance.type.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {ambulance.make} {ambulance.model} ({ambulance.year}) • {ambulance.registrationNumber}
                      </p>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg mb-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-600">Base Location</p>
                        <p className="text-sm font-semibold">{ambulance.baseLocation}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Gauge className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-600">Mileage</p>
                        <p className="text-sm font-semibold">{ambulance.mileage.toLocaleString()} km</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-600">Total Incidents</p>
                        <p className="text-sm font-semibold">{ambulance.totalIncidents}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-600">Next Service</p>
                        <p className="text-sm font-semibold">
                          {ambulance.nextServiceDate || 'Not scheduled'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status-specific notices */}
                  {ambulance.status === 'suspended' && ambulance.suspendedReason && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-xs text-orange-900 font-semibold">Suspended</p>
                          <p className="text-sm text-orange-700">{ambulance.suspendedReason}</p>
                          <p className="text-xs text-orange-600 mt-1">
                            By {ambulance.suspendedBy} on {ambulance.suspendedDate}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {ambulance.status === 'in-service' && ambulance.serviceRecords.length > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
                      <div className="flex items-start gap-2">
                        <Wrench className="h-4 w-4 text-blue-600 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-xs text-blue-900 font-semibold">In Service</p>
                          <p className="text-sm text-blue-700">
                            {ambulance.serviceRecords[ambulance.serviceRecords.length - 1].description}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {ambulance.status === 'disposed' && ambulance.disposedReason && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
                      <div className="flex items-start gap-2">
                        <XCircle className="h-4 w-4 text-red-600 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-xs text-red-900 font-semibold">Disposed</p>
                          <p className="text-sm text-red-700">{ambulance.disposedReason}</p>
                          <p className="text-xs text-red-600 mt-1">
                            By {ambulance.disposedBy} on {ambulance.disposedDate}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => {
                      setSelectedAmbulance(ambulance);
                      setShowDetailsDialog(true);
                    }}>
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </DropdownMenuItem>
                    {ambulance.status !== 'disposed' && (
                      <>
                        <DropdownMenuItem onClick={() => {
                          setSelectedAmbulance(ambulance);
                          setShowEditDialog(true);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {ambulance.status === 'suspended' ? (
                          <DropdownMenuItem onClick={() => handleReactivate(ambulance.id)}>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            Reactivate
                          </DropdownMenuItem>
                        ) : (
                          <>
                            <DropdownMenuItem onClick={() => {
                              setSelectedAmbulance(ambulance);
                              setShowInServiceDialog(true);
                            }}>
                              <Wrench className="h-4 w-4 mr-2" />
                              In Service
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              setSelectedAmbulance(ambulance);
                              setShowSuspendDialog(true);
                            }}>
                              <AlertTriangle className="h-4 w-4 mr-2" />
                              Suspend
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuItem onClick={() => {
                          setSelectedAmbulance(ambulance);
                          setShowDisposeDialog(true);
                        }}>
                          <XCircle className="h-4 w-4 mr-2" />
                          Dispose
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => handleDelete(ambulance.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Record
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredAmbulances.length === 0 && (
          <Card>
            <CardContent className="pt-6 text-center text-gray-500">
              <Truck className="h-12 w-12 mx-auto mb-2 text-gray-400" />
              <p>No ambulances found matching your filters</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogs */}
      <EnrollAmbulanceDialog
        open={showEnrollDialog}
        onClose={() => setShowEnrollDialog(false)}
        onEnroll={handleEnroll}
      />

      {selectedAmbulance && (
        <>
          <EditAmbulanceDialog
            open={showEditDialog}
            onClose={() => {
              setShowEditDialog(false);
              setSelectedAmbulance(null);
            }}
            ambulance={selectedAmbulance}
            onUpdate={handleUpdate}
          />

          <SuspendAmbulanceDialog
            open={showSuspendDialog}
            onClose={() => {
              setShowSuspendDialog(false);
              setSelectedAmbulance(null);
            }}
            ambulance={selectedAmbulance}
            onSuspend={handleSuspend}
          />

          <DisposeAmbulanceDialog
            open={showDisposeDialog}
            onClose={() => {
              setShowDisposeDialog(false);
              setSelectedAmbulance(null);
            }}
            ambulance={selectedAmbulance}
            onDispose={handleDispose}
          />

          <InServiceAmbulanceDialog
            open={showInServiceDialog}
            onClose={() => {
              setShowInServiceDialog(false);
              setSelectedAmbulance(null);
            }}
            ambulance={selectedAmbulance}
            onInService={handleInService}
          />

          <AmbulanceDetailsDialog
            open={showDetailsDialog}
            onClose={() => {
              setShowDetailsDialog(false);
              setSelectedAmbulance(null);
            }}
            ambulance={selectedAmbulance}
          />
        </>
      )}
    </div>
  );
}