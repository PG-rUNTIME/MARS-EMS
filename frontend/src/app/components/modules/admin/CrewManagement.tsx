import { CrewAvailabilityOverview } from '@/app/components/modules/admin/CrewAvailabilityOverview';
import { AddCrewMemberDialog } from '@/app/components/modules/admin/AddCrewMemberDialog';
import { CrewAssignmentDialog } from '@/app/components/modules/admin/CrewAssignmentDialog';
import { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  UserCheck,
  UserX,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Award,
  AlertTriangle,
  Clock,
  Edit,
  MoreVertical,
  Shield,
  Briefcase,
  Building,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  History,
  BarChart3,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Textarea } from '@/app/components/ui/textarea';
import { Checkbox } from '@/app/components/ui/checkbox';

interface DutySchedule {
  monday: { enabled: boolean; startTime: string; endTime: string };
  tuesday: { enabled: boolean; startTime: string; endTime: string };
  wednesday: { enabled: boolean; startTime: string; endTime: string };
  thursday: { enabled: boolean; startTime: string; endTime: string };
  friday: { enabled: boolean; startTime: string; endTime: string };
  saturday: { enabled: boolean; startTime: string; endTime: string };
  sunday: { enabled: boolean; startTime: string; endTime: string };
}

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
  certifications: Certification[];
  joinDate: string;
  lastStatusChange?: string;
  dutySchedule?: DutySchedule;
}

interface Certification {
  name: string;
  issueDate: string;
  expiryDate: string;
  status: 'valid' | 'expiring_soon' | 'expired';
}

interface StatusChangeLog {
  id: string;
  crewMemberId: string;
  crewMemberName: string;
  previousStatus: string;
  newStatus: string;
  reason: string;
  changedBy: string;
  timestamp: string;
}

const mockCrewMembers: CrewMember[] = [
  {
    id: 'CRW-001',
    name: 'Dr. Tendai Chikwanda',
    role: 'doctor',
    dutyStatus: 'on_duty',
    base: 'Harare Central',
    certificationLevel: 'Advanced Life Support',
    phone: '+263 77 123 4567',
    email: 'tendai.c@mars.co.zw',
    assignedAmbulance: 'MARS-01',
    certifications: [
      { name: 'Medical License', issueDate: '2020-01-15', expiryDate: '2027-01-15', status: 'valid' },
      { name: 'ALS Certification', issueDate: '2021-03-20', expiryDate: '2026-03-20', status: 'expiring_soon' },
    ],
    joinDate: '2020-01-15',
    lastStatusChange: '2026-01-16 06:00:00',
  },
  {
    id: 'CRW-002',
    name: 'Sarah Khumalo',
    role: 'emt',
    dutyStatus: 'on_duty',
    base: 'Harare Central',
    certificationLevel: 'EMT-Basic',
    phone: '+263 77 234 5678',
    email: 'sarah.k@mars.co.zw',
    assignedAmbulance: 'MARS-01',
    certifications: [
      { name: 'EMT-B Certification', issueDate: '2022-06-10', expiryDate: '2026-06-10', status: 'valid' },
      { name: 'CPR Certification', issueDate: '2023-01-05', expiryDate: '2025-01-05', status: 'expired' },
    ],
    joinDate: '2022-06-10',
    lastStatusChange: '2026-01-16 06:00:00',
  },
  {
    id: 'CRW-003',
    name: 'John Ncube',
    role: 'paramedic',
    dutyStatus: 'off_duty',
    base: 'Bulawayo',
    certificationLevel: 'Paramedic',
    phone: '+263 77 345 6789',
    email: 'john.n@mars.co.zw',
    assignedAmbulance: 'MARS-15',
    certifications: [
      { name: 'Paramedic License', issueDate: '2019-09-12', expiryDate: '2026-09-12', status: 'valid' },
      { name: 'ACLS Certification', issueDate: '2021-11-08', expiryDate: '2026-11-08', status: 'valid' },
    ],
    joinDate: '2019-09-12',
    lastStatusChange: '2026-01-15 22:00:00',
  },
  {
    id: 'CRW-004',
    name: 'Grace Mutasa',
    role: 'supervisor',
    dutyStatus: 'on_duty',
    base: 'Harare Central',
    certificationLevel: 'Critical Care Paramedic',
    phone: '+263 77 456 7890',
    email: 'grace.m@mars.co.zw',
    certifications: [
      { name: 'CCP License', issueDate: '2018-05-20', expiryDate: '2026-05-20', status: 'valid' },
      { name: 'Leadership Training', issueDate: '2020-03-15', expiryDate: '2028-03-15', status: 'valid' },
    ],
    joinDate: '2018-05-20',
    lastStatusChange: '2026-01-16 06:00:00',
  },
  {
    id: 'CRW-005',
    name: 'Michael Dube',
    role: 'driver',
    dutyStatus: 'on_leave',
    base: 'Chitungwiza',
    certificationLevel: 'Emergency Vehicle Operator',
    phone: '+263 77 567 8901',
    email: 'michael.d@mars.co.zw',
    assignedAmbulance: 'MARS-08',
    certifications: [
      { name: 'Class 1 License', issueDate: '2021-02-10', expiryDate: '2027-02-10', status: 'valid' },
      { name: 'EVOC Certification', issueDate: '2021-04-22', expiryDate: '2026-04-22', status: 'valid' },
    ],
    joinDate: '2021-02-10',
    lastStatusChange: '2026-01-10 08:00:00',
  },
];

const mockStatusLogs: StatusChangeLog[] = [
  {
    id: 'LOG-001',
    crewMemberId: 'CRW-001',
    crewMemberName: 'Dr. Tendai Chikwanda',
    previousStatus: 'off_duty',
    newStatus: 'on_duty',
    reason: 'Start of scheduled shift',
    changedBy: 'Sarah Moyo (Admin)',
    timestamp: '2026-01-16 06:00:00',
  },
  {
    id: 'LOG-002',
    crewMemberId: 'CRW-003',
    crewMemberName: 'John Ncube',
    previousStatus: 'on_duty',
    newStatus: 'off_duty',
    reason: 'End of shift',
    changedBy: 'Sarah Moyo (Admin)',
    timestamp: '2026-01-15 22:00:00',
  },
  {
    id: 'LOG-003',
    crewMemberId: 'CRW-005',
    crewMemberName: 'Michael Dube',
    previousStatus: 'on_duty',
    newStatus: 'on_leave',
    reason: 'Annual leave approved',
    changedBy: 'Sarah Moyo (Admin)',
    timestamp: '2026-01-10 08:00:00',
  },
];

export function CrewManagement() {
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>(mockCrewMembers);
  const [statusLogs, setStatusLogs] = useState<StatusChangeLog[]>(mockStatusLogs);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterBase, setFilterBase] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedCrew, setSelectedCrew] = useState<CrewMember | null>(null);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [showAddCrewDialog, setShowAddCrewDialog] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false);
  const [statusChangeReason, setStatusChangeReason] = useState('');
  const [newStatus, setNewStatus] = useState<CrewMember['dutyStatus']>('on_duty');
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    role: '' as CrewMember['role'],
    certificationLevel: '',
    phone: '',
    email: '',
    base: '',
  });

  const filteredCrew = crewMembers.filter(crew => {
    const matchesSearch = searchQuery === '' ||
      crew.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      crew.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = filterRole === 'all' || crew.role === filterRole;
    const matchesBase = filterBase === 'all' || crew.base === filterBase;
    const matchesStatus = filterStatus === 'all' || crew.dutyStatus === filterStatus;

    return matchesSearch && matchesRole && matchesBase && matchesStatus;
  });

  const getDutyStatusColor = (status: string) => {
    switch (status) {
      case 'on_duty':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'off_duty':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'on_leave':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'suspended':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getDutyStatusIcon = (status: string) => {
    switch (status) {
      case 'on_duty':
        return <UserCheck className="h-4 w-4" />;
      case 'off_duty':
        return <UserX className="h-4 w-4" />;
      case 'on_leave':
        return <Calendar className="h-4 w-4" />;
      case 'suspended':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Users className="h-4 w-4" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'doctor':
        return 'bg-purple-100 text-purple-800';
      case 'paramedic':
        return 'bg-blue-100 text-blue-800';
      case 'emt':
        return 'bg-green-100 text-green-800';
      case 'driver':
        return 'bg-orange-100 text-orange-800';
      case 'supervisor':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getCertificationStatusColor = (status: string) => {
    switch (status) {
      case 'valid':
        return 'text-green-600';
      case 'expiring_soon':
        return 'text-yellow-600';
      case 'expired':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const handleStatusChange = () => {
    if (!selectedCrew || !statusChangeReason.trim()) return;

    const previousStatus = selectedCrew.dutyStatus;
    
    // Update crew member status
    setCrewMembers(crewMembers.map(crew =>
      crew.id === selectedCrew.id
        ? { ...crew, dutyStatus: newStatus, lastStatusChange: new Date().toISOString() }
        : crew
    ));

    // Add to audit log
    const newLog: StatusChangeLog = {
      id: `LOG-${String(statusLogs.length + 1).padStart(3, '0')}`,
      crewMemberId: selectedCrew.id,
      crewMemberName: selectedCrew.name,
      previousStatus: previousStatus,
      newStatus: newStatus,
      reason: statusChangeReason,
      changedBy: 'Sarah Moyo (Admin)',
      timestamp: new Date().toLocaleString('en-GB', { 
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(',', ''),
    };
    setStatusLogs([newLog, ...statusLogs]);

    setShowStatusDialog(false);
    setStatusChangeReason('');
  };

  const onDutyCount = crewMembers.filter(c => c.dutyStatus === 'on_duty').length;
  const offDutyCount = crewMembers.filter(c => c.dutyStatus === 'off_duty').length;
  const onLeaveCount = crewMembers.filter(c => c.dutyStatus === 'on_leave').length;
  const expiredCertsCount = crewMembers.reduce((acc, crew) => 
    acc + crew.certifications.filter(cert => cert.status === 'expired').length, 0
  );

  const handleEditSave = () => {
    if (!selectedCrew || !editForm.name.trim()) return;
    setCrewMembers(crewMembers.map(crew =>
      crew.id === selectedCrew.id
        ? { ...crew, ...editForm }
        : crew
    ));
    setShowEditDialog(false);
  };

  const handleAddCrew = (crewData: any) => {
    const newCrew: CrewMember = {
      id: `CRW-${String(crewMembers.length + 1).padStart(3, '0')}`,
      ...crewData,
    };
    setCrewMembers([...crewMembers, newCrew]);
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Crew Management</h1>
          <p className="text-gray-600 mt-1">Administrative control of crew readiness and duty status</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowAuditLog(true)}>
            <History className="h-4 w-4 mr-2" />
            Audit Log
          </Button>
          <Button onClick={() => setShowAddCrewDialog(true)} className="bg-red-600 hover:bg-red-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Crew Member
          </Button>
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="directory" className="w-full">
        <TabsList>
          <TabsTrigger value="directory">
            <Users className="h-4 w-4 mr-2" />
            Crew Directory
          </TabsTrigger>
          <TabsTrigger value="availability">
            <BarChart3 className="h-4 w-4 mr-2" />
            Availability Overview
          </TabsTrigger>
        </TabsList>

        {/* Crew Directory Tab */}
        <TabsContent value="directory" className="space-y-6 mt-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">On Duty</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-green-600">{onDutyCount}</span>
                  <UserCheck className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Off Duty</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-gray-600">{offDutyCount}</span>
                  <UserX className="h-8 w-8 text-gray-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">On Leave</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-blue-600">{onLeaveCount}</span>
                  <Calendar className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card className={expiredCertsCount > 0 ? 'border-red-300 bg-red-50' : ''}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Expired Certifications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className={`text-3xl font-bold ${expiredCertsCount > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                    {expiredCertsCount}
                  </span>
                  <AlertTriangle className={`h-8 w-8 ${expiredCertsCount > 0 ? 'text-red-600' : 'text-gray-600'}`} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={filterRole} onValueChange={setFilterRole}>
                  <SelectTrigger className="w-full md:w-48">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="doctor">Doctor</SelectItem>
                    <SelectItem value="paramedic">Paramedic</SelectItem>
                    <SelectItem value="emt">EMT</SelectItem>
                    <SelectItem value="driver">Driver</SelectItem>
                    <SelectItem value="supervisor">Supervisor</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterBase} onValueChange={setFilterBase}>
                  <SelectTrigger className="w-full md:w-48">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Base" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Bases</SelectItem>
                    <SelectItem value="Harare Central">Harare Central</SelectItem>
                    <SelectItem value="Bulawayo">Bulawayo</SelectItem>
                    <SelectItem value="Chitungwiza">Chitungwiza</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full md:w-48">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="on_duty">On Duty</SelectItem>
                    <SelectItem value="off_duty">Off Duty</SelectItem>
                    <SelectItem value="on_leave">On Leave</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Crew Directory */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCrew.map((crew) => {
              const hasExpiredCerts = crew.certifications.some(cert => cert.status === 'expired');
              const hasExpiringSoon = crew.certifications.some(cert => cert.status === 'expiring_soon');

              return (
                <Card key={crew.id} className={`hover:shadow-lg transition-shadow ${hasExpiredCerts ? 'border-red-300' : ''}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-red-600 text-white font-semibold">
                            {crew.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-base">{crew.name}</CardTitle>
                          <p className="text-xs text-gray-500 font-mono mt-0.5">{crew.id}</p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => {
                            setSelectedCrew(crew);
                            setShowProfileDialog(true);
                          }}>
                            <FileText className="h-4 w-4 mr-2" />
                            View Full Profile
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setSelectedCrew(crew);
                            setNewStatus(crew.dutyStatus);
                            setShowStatusDialog(true);
                          }}>
                            <Clock className="h-4 w-4 mr-2" />
                            Change Duty Status
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => {
                            setSelectedCrew(crew);
                            setEditForm({
                              name: crew.name,
                              role: crew.role,
                              certificationLevel: crew.certificationLevel,
                              phone: crew.phone,
                              email: crew.email,
                              base: crew.base,
                            });
                            setShowEditDialog(true);
                          }}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Profile
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge className={getRoleColor(crew.role)}>
                        <Briefcase className="h-3 w-3 mr-1" />
                        {crew.role.toUpperCase()}
                      </Badge>
                      <Badge className={`${getDutyStatusColor(crew.dutyStatus)} border font-semibold`}>
                        {getDutyStatusIcon(crew.dutyStatus)}
                        <span className="ml-1">{crew.dutyStatus.replace('_', ' ').toUpperCase()}</span>
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Shield className="h-3.5 w-3.5" />
                        <span>{crew.certificationLevel}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Building className="h-3.5 w-3.5" />
                        <span>{crew.base}</span>
                      </div>
                      {crew.assignedAmbulance && (
                        <div className="flex items-center gap-2 text-blue-600">
                          <MapPin className="h-3.5 w-3.5" />
                          <span className="font-medium">{crew.assignedAmbulance}</span>
                        </div>
                      )}
                    </div>

                    {/* Certification Alerts */}
                    {(hasExpiredCerts || hasExpiringSoon) && (
                      <div className="pt-3 border-t">
                        {hasExpiredCerts && (
                          <div className="flex items-center gap-2 text-xs text-red-600 mb-1">
                            <XCircle className="h-3.5 w-3.5" />
                            <span className="font-medium">Expired certifications</span>
                          </div>
                        )}
                        {hasExpiringSoon && !hasExpiredCerts && (
                          <div className="flex items-center gap-2 text-xs text-yellow-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span className="font-medium">Certifications expiring soon</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-3 border-t space-y-1 text-xs text-gray-500">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3 w-3" />
                        <span>{crew.phone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3 w-3" />
                        <span>{crew.email}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredCrew.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No crew members found</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Availability Overview Tab */}
        <TabsContent value="availability" className="space-y-6 mt-6">
          <CrewAvailabilityOverview />
        </TabsContent>
      </Tabs>

      {/* Crew Profile Dialog */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crew Member Profile</DialogTitle>
            <DialogDescription>
              {selectedCrew?.id} • {selectedCrew?.role}
            </DialogDescription>
          </DialogHeader>

          {selectedCrew && (
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="certifications">Certifications</TabsTrigger>
                <TabsTrigger value="history">Duty History</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-4 mt-4">
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-red-600 text-white text-xl font-semibold">
                      {selectedCrew.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">{selectedCrew.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge className={getRoleColor(selectedCrew.role)}>
                        {selectedCrew.role.toUpperCase()}
                      </Badge>
                      <Badge className={getDutyStatusColor(selectedCrew.dutyStatus)}>
                        {selectedCrew.dutyStatus.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Employee ID</Label>
                    <p className="font-mono font-medium">{selectedCrew.id}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Join Date</Label>
                    <p className="font-medium">{new Date(selectedCrew.joinDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Certification Level</Label>
                    <p className="font-medium">{selectedCrew.certificationLevel}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Assigned Base</Label>
                    <p className="font-medium">{selectedCrew.base}</p>
                  </div>
                  {selectedCrew.assignedAmbulance && (
                    <div>
                      <Label className="text-xs text-gray-500">Default Ambulance</Label>
                      <p className="font-medium">{selectedCrew.assignedAmbulance}</p>
                    </div>
                  )}
                  {selectedCrew.lastStatusChange && (
                    <div>
                      <Label className="text-xs text-gray-500">Last Status Change</Label>
                      <p className="font-medium text-sm">{new Date(selectedCrew.lastStatusChange).toLocaleString()}</p>
                    </div>
                  )}
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold mb-3">Contact Information</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <span>{selectedCrew.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-500" />
                      <span>{selectedCrew.email}</span>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="certifications" className="space-y-3 mt-4">
                {selectedCrew.certifications.map((cert, idx) => (
                  <Card key={idx} className={cert.status === 'expired' ? 'border-red-300 bg-red-50' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Award className={`h-4 w-4 ${getCertificationStatusColor(cert.status)}`} />
                            <h4 className="font-semibold">{cert.name}</h4>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <Label className="text-xs text-gray-500">Issue Date</Label>
                              <p>{new Date(cert.issueDate).toLocaleDateString()}</p>
                            </div>
                            <div>
                              <Label className="text-xs text-gray-500">Expiry Date</Label>
                              <p className={getCertificationStatusColor(cert.status)}>
                                {new Date(cert.expiryDate).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>
                        <Badge 
                          className={
                            cert.status === 'valid' ? 'bg-green-100 text-green-800' :
                            cert.status === 'expiring_soon' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }
                        >
                          {cert.status === 'valid' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                          {cert.status === 'expiring_soon' && <AlertCircle className="h-3 w-3 mr-1" />}
                          {cert.status === 'expired' && <XCircle className="h-3 w-3 mr-1" />}
                          {cert.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="history" className="mt-4">
                <div className="space-y-3">
                  {statusLogs
                    .filter(log => log.crewMemberId === selectedCrew.id)
                    .map((log) => (
                      <Card key={log.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge className={getDutyStatusColor(log.previousStatus)} variant="outline">
                                {log.previousStatus.replace('_', ' ')}
                              </Badge>
                              <span className="text-gray-400">→</span>
                              <Badge className={getDutyStatusColor(log.newStatus)}>
                                {log.newStatus.replace('_', ' ')}
                              </Badge>
                            </div>
                            <span className="text-xs text-gray-500">{log.timestamp}</span>
                          </div>
                          <p className="text-sm text-gray-600 mb-1">{log.reason}</p>
                          <p className="text-xs text-gray-500">Changed by: {log.changedBy}</p>
                        </CardContent>
                      </Card>
                    ))}
                  {statusLogs.filter(log => log.crewMemberId === selectedCrew.id).length === 0 && (
                    <p className="text-center text-gray-500 py-8">No duty history available</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowProfileDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Duty Status Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Duty Status</DialogTitle>
            <DialogDescription>
              Update duty status for {selectedCrew?.name}
            </DialogDescription>
          </DialogHeader>

          {selectedCrew && (
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">Current Status:</span>
                  <Badge className={getDutyStatusColor(selectedCrew.dutyStatus)}>
                    {getDutyStatusIcon(selectedCrew.dutyStatus)}
                    <span className="ml-1">{selectedCrew.dutyStatus.replace('_', ' ').toUpperCase()}</span>
                  </Badge>
                </div>
              </div>

              <div>
                <Label>New Status</Label>
                <Select value={newStatus} onValueChange={(value) => setNewStatus(value as CrewMember['dutyStatus'])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="on_duty">On Duty</SelectItem>
                    <SelectItem value="off_duty">Off Duty</SelectItem>
                    <SelectItem value="on_leave">On Leave</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Reason for Change <span className="text-red-600">*</span></Label>
                <Textarea
                  placeholder="Enter reason for status change (required for audit trail)..."
                  value={statusChangeReason}
                  onChange={(e) => setStatusChangeReason(e.target.value)}
                  rows={3}
                />
                <p className="text-xs text-gray-500 mt-1">
                  This will be logged with timestamp and admin user ID
                </p>
              </div>

              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                  <div className="text-xs text-yellow-800">
                    <p className="font-medium mb-1">Important:</p>
                    <p>Status changes are immediately visible to dispatchers and affect crew availability for incident assignment.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowStatusDialog(false);
              setStatusChangeReason('');
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleStatusChange}
              disabled={!statusChangeReason.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              <Clock className="h-4 w-4 mr-2" />
              Update Status
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Audit Log Dialog */}
      <Dialog open={showAuditLog} onOpenChange={setShowAuditLog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Duty Status Audit Log</DialogTitle>
            <DialogDescription>
              Complete history of all crew duty status changes
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {statusLogs.map((log) => (
              <Card key={log.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold">{log.crewMemberName}</h4>
                      <p className="text-xs text-gray-500 font-mono">{log.crewMemberId}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{log.timestamp}</p>
                      <p className="text-xs text-gray-500">{log.changedBy}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={getDutyStatusColor(log.previousStatus)} variant="outline">
                      {log.previousStatus.replace('_', ' ')}
                    </Badge>
                    <span className="text-gray-400">→</span>
                    <Badge className={getDutyStatusColor(log.newStatus)}>
                      {log.newStatus.replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="p-2 bg-gray-50 rounded text-sm text-gray-700">
                    <span className="text-xs text-gray-500 font-medium">Reason: </span>
                    {log.reason}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAuditLog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Crew Member Dialog */}
      <CrewAssignmentDialog
        open={showAssignmentDialog}
        onClose={() => setShowAssignmentDialog(false)}
        baseName="All Bases"
        baseCode="ALL"
        crewMembers={crewMembers}
        allBases={[
          { id: 'base-1', name: 'Harare Central', code: 'Harare Central' },
          { id: 'base-2', name: 'Bulawayo', code: 'Bulawayo' },
          { id: 'base-3', name: 'Chitungwiza', code: 'Chitungwiza' },
          { id: 'base-4', name: 'Mutare', code: 'Mutare' },
        ]}
        onAssignCrew={(crewId, baseCode) => {
          setCrewMembers(prev =>
            prev.map(c => c.id === crewId ? { ...c, base: baseCode } : c)
          );
        }}
        onUnassignCrew={(crewId) => {
          setCrewMembers(prev =>
            prev.map(c => c.id === crewId ? { ...c, assignedAmbulance: undefined } : c)
          );
        }}
      />
      {/* Edit Profile Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>
              Update crew member details for {selectedCrew?.id}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Full Name <span className="text-red-600">*</span></Label>
              <Input
                value={editForm.name}
                onChange={(e: { target: { value: string } }) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="Full name"
              />
            </div>

            <div>
              <Label>Role</Label>
              <Select value={editForm.role} onValueChange={(v: string) => setEditForm({ ...editForm, role: v as CrewMember['role'] })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="doctor">Doctor</SelectItem>
                  <SelectItem value="paramedic">Paramedic</SelectItem>
                  <SelectItem value="emt">EMT</SelectItem>
                  <SelectItem value="driver">Driver</SelectItem>
                  <SelectItem value="supervisor">Supervisor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Certification Level</Label>
              <Input
                value={editForm.certificationLevel}
                onChange={(e: { target: { value: string } }) => setEditForm({ ...editForm, certificationLevel: e.target.value })}
                placeholder="e.g. Advanced Life Support"
              />
            </div>

            <div>
              <Label>Phone</Label>
              <Input
                value={editForm.phone}
                onChange={(e: { target: { value: string } }) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="+263 77 xxx xxxx"
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                value={editForm.email}
                onChange={(e: { target: { value: string } }) => setEditForm({ ...editForm, email: e.target.value })}
                placeholder="name@mars.co.zw"
                type="email"
              />
            </div>

            <div>
              <Label>Base</Label>
              <Select value={editForm.base} onValueChange={(v: string) => setEditForm({ ...editForm, base: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Harare Central">Harare Central</SelectItem>
                  <SelectItem value="Bulawayo">Bulawayo</SelectItem>
                  <SelectItem value="Chitungwiza">Chitungwiza</SelectItem>
                  <SelectItem value="Mutare">Mutare</SelectItem>
                  <SelectItem value="Avondale">Avondale</SelectItem>
                  <SelectItem value="Eastlea">Eastlea</SelectItem>
                  <SelectItem value="Borrowdale">Borrowdale</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditSave}
              disabled={!editForm.name.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AddCrewMemberDialog
        open={showAddCrewDialog}
        onOpenChange={setShowAddCrewDialog}
        onAdd={handleAddCrew}
      />
    </div>
  );
}