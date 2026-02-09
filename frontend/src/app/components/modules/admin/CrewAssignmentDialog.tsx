import { useState } from 'react';
import {
  Users,
  UserPlus,
  UserMinus,
  Search,
  ArrowRight,
  Building2,
  Phone,
  Mail,
  Award,
  X,
  AlertCircle,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { Label } from '@/app/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { Card, CardContent } from '@/app/components/ui/card';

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

interface CrewAssignmentDialogProps {
  open: boolean;
  onClose: () => void;
  baseName: string;
  baseCode: string;
  crewMembers: CrewMember[];
  allBases: Array<{ id: string; name: string; code: string }>;
  onAssignCrew: (crewId: string, baseCode: string) => void;
  onUnassignCrew: (crewId: string) => void;
}

export function CrewAssignmentDialog({
  open,
  onClose,
  baseName,
  baseCode,
  crewMembers,
  allBases,
  onAssignCrew,
  onUnassignCrew,
}: CrewAssignmentDialogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [assigningCrew, setAssigningCrew] = useState<CrewMember | null>(null);
  const [targetBase, setTargetBase] = useState<string>('');

  // Filter crew members assigned to this base
  const assignedCrew = crewMembers.filter(crew => crew.base === baseCode);
  
  // Filter unassigned or crew from other bases for assignment
  const availableCrew = crewMembers.filter(crew => {
    const matchesSearch = crew.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          crew.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === 'all' || crew.role === selectedRole;
    const matchesStatus = selectedStatus === 'all' || crew.dutyStatus === selectedStatus;
    
    return matchesSearch && matchesRole && matchesStatus;
  });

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'on_duty':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'off_duty':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'on_leave':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'suspended':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'on_duty':
        return 'On Duty';
      case 'off_duty':
        return 'Off Duty';
      case 'on_leave':
        return 'On Leave';
      case 'suspended':
        return 'Suspended';
      default:
        return status;
    }
  };

  const handleAssignCrew = (crewId: string) => {
    onAssignCrew(crewId, baseCode);
    setAssigningCrew(null);
    setTargetBase('');
  };

  const handleReassignCrew = () => {
    if (assigningCrew && targetBase) {
      onAssignCrew(assigningCrew.id, targetBase);
      setAssigningCrew(null);
      setTargetBase('');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <DialogTitle className="text-xl font-bold flex items-center gap-3">
                  <Users className="h-5 w-5 text-red-600" />
                  Crew Assignment - {baseName}
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-500 mt-1">
                  Base Code: {baseCode} • {assignedCrew.length} crew member(s) assigned
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="absolute right-4 top-4"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Assigned Crew Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-base">Currently Assigned ({assignedCrew.length})</h3>
              </div>
              
              {assignedCrew.length === 0 ? (
                <Card className="bg-gray-50">
                  <CardContent className="pt-6 text-center text-gray-500">
                    <Users className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                    <p>No crew members assigned to this base yet</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  {assignedCrew.map((crew) => (
                    <Card key={crew.id} className="hover:shadow-sm transition-shadow">
                      <CardContent className="pt-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-red-100 text-red-700 font-semibold">
                                {crew.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-semibold">{crew.name}</h4>
                                <Badge className={getRoleColor(crew.role)}>
                                  {crew.role.toUpperCase()}
                                </Badge>
                                <Badge className={getStatusColor(crew.dutyStatus)}>
                                  {getStatusLabel(crew.dutyStatus)}
                                </Badge>
                              </div>
                              
                              <div className="flex items-center gap-4 text-xs text-gray-600">
                                <div className="flex items-center gap-1">
                                  <Award className="h-3 w-3" />
                                  <span>{crew.certificationLevel}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  <span>{crew.phone}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  <span>{crew.email}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setAssigningCrew(crew)}
                            >
                              <ArrowRight className="h-3.5 w-3.5 mr-1" />
                              Reassign
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => onUnassignCrew(crew.id)}
                            >
                              <UserMinus className="h-3.5 w-3.5 mr-1" />
                              Unassign
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Available Crew Section */}
            <div className="border-t pt-6">
              <h3 className="font-semibold text-base mb-4">All Crew Members</h3>
              
              {/* Filters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search crew members..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by role" />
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
                
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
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

              {/* Crew List */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {availableCrew.map((crew) => {
                  const isAssignedHere = crew.base === baseCode;
                  
                  return (
                    <Card key={crew.id} className={`hover:shadow-sm transition-shadow ${isAssignedHere ? 'bg-blue-50 border-blue-200' : ''}`}>
                      <CardContent className="pt-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-red-100 text-red-700 font-semibold">
                                {crew.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-semibold">{crew.name}</h4>
                                <Badge className={getRoleColor(crew.role)}>
                                  {crew.role.toUpperCase()}
                                </Badge>
                                <Badge className={getStatusColor(crew.dutyStatus)}>
                                  {getStatusLabel(crew.dutyStatus)}
                                </Badge>
                              </div>
                              
                              <div className="flex items-center gap-4 text-xs text-gray-600">
                                <div className="flex items-center gap-1">
                                  <Building2 className="h-3 w-3" />
                                  <span>{crew.base || 'Unassigned'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Award className="h-3 w-3" />
                                  <span>{crew.certificationLevel}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="ml-4">
                            {isAssignedHere ? (
                              <Badge className="bg-blue-600 text-white">
                                Assigned Here
                              </Badge>
                            ) : (
                              <Button
                                size="sm"
                                className="bg-red-600 hover:bg-red-700"
                                onClick={() => handleAssignCrew(crew.id)}
                              >
                                <UserPlus className="h-3.5 w-3.5 mr-1" />
                                Assign to {baseCode}
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reassignment Dialog */}
      <Dialog open={!!assigningCrew} onOpenChange={() => setAssigningCrew(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign Crew Member</DialogTitle>
            <DialogDescription>
              Select a new base for {assigningCrew?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-semibold">Current Base: {assigningCrew?.base}</p>
                <p className="text-xs mt-1">This crew member will be moved to the selected base</p>
              </div>
            </div>

            <Label htmlFor="targetBase" className="mb-2 block">
              Select Target Base
            </Label>
            <Select value={targetBase} onValueChange={setTargetBase}>
              <SelectTrigger id="targetBase">
                <SelectValue placeholder="Choose a base..." />
              </SelectTrigger>
              <SelectContent>
                {allBases
                  .filter(base => base.code !== assigningCrew?.base)
                  .map(base => (
                    <SelectItem key={base.id} value={base.code}>
                      {base.name} ({base.code})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setAssigningCrew(null);
                setTargetBase('');
              }}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-red-600 hover:bg-red-700"
              onClick={handleReassignCrew}
              disabled={!targetBase}
            >
              <ArrowRight className="h-4 w-4 mr-2" />
              Reassign to {targetBase}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
