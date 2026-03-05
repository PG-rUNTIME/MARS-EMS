import { useState } from 'react';
import {
  ClipboardList,
  Search,
  Filter,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Users,
  Eye,
  RefreshCw,
  Download,
} from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Checkbox } from '@/app/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { ClaimDetailDialog } from './ClaimDetailDialog';
import { ReassignClaimsDialog } from './ReassignClaimsDialog';
import type { Claim, ClaimStatus, SLAStatus } from '@/app/types/claimsSupervisor';

export function ClaimsMasterList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterOfficer, setFilterOfficer] = useState<string>('all');
  const [filterAging, setFilterAging] = useState<string>('all');
  const [filterSLA, setFilterSLA] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('aging-desc');
  const [selectedClaims, setSelectedClaims] = useState<string[]>([]);
  const [showClaimDetail, setShowClaimDetail] = useState(false);
  const [showReassignDialog, setShowReassignDialog] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  const [claims, setClaims] = useState<Claim[]>([
    {
      id: 'CLM-2024-001',
      patientName: 'John Doe',
      incidentId: 'INC-2024-5432',
      medicalAidProvider: 'CIMAS',
      membershipNumber: 'CIM-12345678',
      claimAmount: 15450.00,
      status: 'submitted',
      assignedOfficer: 'Grace Mutasa',
      assignedOfficerId: 'CLM-001',
      createdAt: '2026-01-10T09:00:00Z',
      updatedAt: '2026-01-18T14:30:00Z',
      submittedAt: '2026-01-18T14:30:00Z',
      timeInSystem: 216, // 9 days
      timeInCurrentStatus: 24, // 1 day
      slaStatus: 'breached',
      slaDueDate: '2026-01-17T09:00:00Z',
      reassignmentHistory: [],
      timeline: [],
    },
    {
      id: 'CLM-2024-002',
      patientName: 'Mary Smith',
      incidentId: 'INC-2024-5433',
      medicalAidProvider: 'PSMAS',
      membershipNumber: 'PSM-87654321',
      claimAmount: 8920.00,
      status: 'in-progress',
      assignedOfficer: 'Patrick Ndlovu',
      assignedOfficerId: 'CLM-003',
      createdAt: '2026-01-15T11:00:00Z',
      updatedAt: '2026-01-19T10:00:00Z',
      timeInSystem: 96, // 4 days
      timeInCurrentStatus: 72, // 3 days
      slaStatus: 'at-risk',
      slaDueDate: '2026-01-20T11:00:00Z',
      reassignmentHistory: [],
      timeline: [],
    },
    {
      id: 'CLM-2024-003',
      patientName: 'Peter Moyo',
      incidentId: 'INC-2024-5434',
      medicalAidProvider: 'First Mutual',
      membershipNumber: 'FMH-11223344',
      claimAmount: 12300.00,
      status: 'pending',
      assignedOfficer: 'Tendai Moyo',
      assignedOfficerId: 'CLM-002',
      createdAt: '2026-01-12T08:30:00Z',
      updatedAt: '2026-01-17T16:00:00Z',
      submittedAt: '2026-01-17T16:00:00Z',
      timeInSystem: 168, // 7 days
      timeInCurrentStatus: 48, // 2 days
      slaStatus: 'compliant',
      slaDueDate: '2026-01-19T08:30:00Z',
      reassignmentHistory: [],
      timeline: [],
    },
    {
      id: 'CLM-2024-004',
      patientName: 'Sarah Ncube',
      incidentId: 'INC-2024-5435',
      medicalAidProvider: 'CIMAS',
      membershipNumber: 'CIM-99887766',
      claimAmount: 22150.00,
      status: 'new',
      assignedOfficer: 'Grace Mutasa',
      assignedOfficerId: 'CLM-001',
      createdAt: '2026-01-18T15:00:00Z',
      updatedAt: '2026-01-18T15:00:00Z',
      timeInSystem: 24, // 1 day
      timeInCurrentStatus: 24, // 1 day
      slaStatus: 'compliant',
      slaDueDate: '2026-01-25T15:00:00Z',
      reassignmentHistory: [],
      timeline: [],
    },
    {
      id: 'CLM-2024-005',
      patientName: 'David Chikwanda',
      incidentId: 'INC-2024-5436',
      medicalAidProvider: 'PSMAS',
      membershipNumber: 'PSM-55443322',
      claimAmount: 5670.00,
      status: 'disputed',
      assignedOfficer: 'Rudo Chikwanda',
      assignedOfficerId: 'CLM-004',
      createdAt: '2025-12-28T10:00:00Z',
      updatedAt: '2026-01-15T12:00:00Z',
      timeInSystem: 528, // 22 days
      timeInCurrentStatus: 96, // 4 days
      slaStatus: 'breached',
      slaDueDate: '2026-01-04T10:00:00Z',
      reassignmentHistory: [],
      timeline: [],
    },
  ]);

  const officers = [
    { id: 'CLM-001', name: 'Grace Mutasa' },
    { id: 'CLM-002', name: 'Tendai Moyo' },
    { id: 'CLM-003', name: 'Patrick Ndlovu' },
    { id: 'CLM-004', name: 'Rudo Chikwanda' },
  ];

  const filteredClaims = claims.filter(claim => {
    const matchesSearch = 
      claim.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claim.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claim.medicalAidProvider.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claim.membershipNumber.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' || claim.status === filterStatus;
    const matchesOfficer = filterOfficer === 'all' || claim.assignedOfficerId === filterOfficer;
    const matchesSLA = filterSLA === 'all' || claim.slaStatus === filterSLA;
    
    const matchesAging = 
      filterAging === 'all' ||
      (filterAging === '0-3' && claim.timeInSystem <= 72) ||
      (filterAging === '4-7' && claim.timeInSystem > 72 && claim.timeInSystem <= 168) ||
      (filterAging === '8-14' && claim.timeInSystem > 168 && claim.timeInSystem <= 336) ||
      (filterAging === '15+' && claim.timeInSystem > 336);

    return matchesSearch && matchesStatus && matchesOfficer && matchesSLA && matchesAging;
  });

  const sortedClaims = [...filteredClaims].sort((a, b) => {
    switch (sortBy) {
      case 'aging-desc':
        return b.timeInSystem - a.timeInSystem;
      case 'aging-asc':
        return a.timeInSystem - b.timeInSystem;
      case 'amount-desc':
        return b.claimAmount - a.claimAmount;
      case 'amount-asc':
        return a.claimAmount - b.claimAmount;
      case 'sla':
        const slaOrder = { breached: 0, 'at-risk': 1, compliant: 2 };
        return slaOrder[a.slaStatus] - slaOrder[b.slaStatus];
      default:
        return 0;
    }
  });

  const getStatusColor = (status: ClaimStatus) => {
    switch (status) {
      case 'new':
        return 'bg-blue-100 text-blue-800';
      case 'in-progress':
        return 'bg-purple-100 text-purple-800';
      case 'submitted':
        return 'bg-cyan-100 text-cyan-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'disputed':
        return 'bg-orange-100 text-orange-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
    }
  };

  const getSLAColor = (status: SLAStatus) => {
    switch (status) {
      case 'compliant':
        return 'bg-green-100 text-green-800';
      case 'at-risk':
        return 'bg-orange-100 text-orange-800';
      case 'breached':
        return 'bg-red-100 text-red-800';
    }
  };

  const formatTimeInSystem = (hours: number) => {
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (days === 0) return `${remainingHours}h`;
    if (remainingHours === 0) return `${days}d`;
    return `${days}d ${remainingHours}h`;
  };

  const toggleClaimSelection = (claimId: string) => {
    setSelectedClaims(prev =>
      prev.includes(claimId)
        ? prev.filter(id => id !== claimId)
        : [...prev, claimId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedClaims.length === sortedClaims.length) {
      setSelectedClaims([]);
    } else {
      setSelectedClaims(sortedClaims.map(c => c.id));
    }
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardList className="h-6 w-6" />
            Claims Master List
          </h1>
          <p className="text-gray-600 mt-1">Complete oversight of all claims across officers</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          {selectedClaims.length > 0 && (
            <Button
              onClick={() => setShowReassignDialog(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Reassign ({selectedClaims.length})
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search claims..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="disputed">Disputed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterOfficer} onValueChange={setFilterOfficer}>
              <SelectTrigger>
                <SelectValue placeholder="Officer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Officers</SelectItem>
                {officers.map(officer => (
                  <SelectItem key={officer.id} value={officer.id}>
                    {officer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterAging} onValueChange={setFilterAging}>
              <SelectTrigger>
                <SelectValue placeholder="Aging" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ages</SelectItem>
                <SelectItem value="0-3">0-3 Days</SelectItem>
                <SelectItem value="4-7">4-7 Days</SelectItem>
                <SelectItem value="8-14">8-14 Days</SelectItem>
                <SelectItem value="15+">15+ Days</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterSLA} onValueChange={setFilterSLA}>
              <SelectTrigger>
                <SelectValue placeholder="SLA Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All SLA</SelectItem>
                <SelectItem value="compliant">Compliant</SelectItem>
                <SelectItem value="at-risk">At Risk</SelectItem>
                <SelectItem value="breached">Breached</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">
                  Showing {sortedClaims.length} of {claims.length} claims
                </span>
              </div>
              {selectedClaims.length > 0 && (
                <span className="text-sm font-semibold text-blue-600">
                  {selectedClaims.length} selected
                </span>
              )}
            </div>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="aging-desc">Oldest First</SelectItem>
                <SelectItem value="aging-asc">Newest First</SelectItem>
                <SelectItem value="amount-desc">Highest Value</SelectItem>
                <SelectItem value="amount-asc">Lowest Value</SelectItem>
                <SelectItem value="sla">SLA Priority</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Claims Table Header */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3 text-xs font-semibold text-gray-600 uppercase">
            <div className="w-10">
              <Checkbox
                checked={selectedClaims.length === sortedClaims.length && sortedClaims.length > 0}
                onCheckedChange={toggleSelectAll}
              />
            </div>
            <div className="w-32">Claim ID</div>
            <div className="flex-1">Patient / Incident</div>
            <div className="w-40">Medical Aid</div>
            <div className="w-32 text-right">Amount</div>
            <div className="w-40">Assigned Officer</div>
            <div className="w-28">Status</div>
            <div className="w-24 text-center">Aging</div>
            <div className="w-24 text-center">SLA</div>
            <div className="w-36 text-center">Actions</div>
          </div>
        </CardContent>
      </Card>

      {/* Claims List */}
      <div className="space-y-2">
        {sortedClaims.map(claim => (
          <Card key={claim.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10">
                  <Checkbox
                    checked={selectedClaims.includes(claim.id)}
                    onCheckedChange={() => toggleClaimSelection(claim.id)}
                  />
                </div>

                <div className="w-32">
                  <p className="font-mono text-sm font-semibold text-gray-900">{claim.id}</p>
                  <p className="text-xs text-gray-500">{formatTimeInSystem(claim.timeInSystem)}</p>
                </div>

                <div className="flex-1">
                  <p className="font-semibold text-gray-900">{claim.patientName}</p>
                  <p className="text-xs text-gray-600">{claim.incidentId}</p>
                </div>

                <div className="w-40">
                  <p className="text-sm font-semibold text-gray-900">{claim.medicalAidProvider}</p>
                  <p className="text-xs text-gray-600">{claim.membershipNumber}</p>
                </div>

                <div className="w-32 text-right">
                  <p className="font-semibold text-green-600">
                    ${claim.claimAmount.toLocaleString()}
                  </p>
                </div>

                <div className="w-40">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{claim.assignedOfficer}</p>
                      <p className="text-xs text-gray-500">{claim.assignedOfficerId}</p>
                    </div>
                  </div>
                </div>

                <div className="w-28">
                  <Badge className={getStatusColor(claim.status)}>
                    {claim.status.replace('-', ' ')}
                  </Badge>
                </div>

                <div className="w-24 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-semibold">{Math.floor(claim.timeInSystem / 24)}d</span>
                  </div>
                </div>

                <div className="w-24 text-center">
                  <Badge className={getSLAColor(claim.slaStatus)}>
                    {claim.slaStatus === 'at-risk' ? (
                      <AlertTriangle className="h-3 w-3 mr-1" />
                    ) : claim.slaStatus === 'breached' ? (
                      <AlertTriangle className="h-3 w-3 mr-1" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                    )}
                    {claim.slaStatus}
                  </Badge>
                </div>

                <div className="w-24 text-center flex gap-1 justify-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    title="View Details"
                    onClick={() => {
                      setSelectedClaim(claim);
                      setShowClaimDetail(true);
                    }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  {(claim.status === 'submitted' || claim.status === 'in-progress') && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Approve"
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                        onClick={() => {
                          setClaims(prev =>
                            prev.map(c =>
                              c.id === claim.id ? { ...c, status: 'paid' as ClaimStatus, updatedAt: new Date().toISOString() } : c
                            )
                          );
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Reject"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => {
                          setClaims(prev =>
                            prev.map(c =>
                              c.id === claim.id ? { ...c, status: 'rejected' as ClaimStatus, updatedAt: new Date().toISOString() } : c
                            )
                          );
                        }}
                      >
                        <AlertTriangle className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialogs */}
      {selectedClaim && (
        <ClaimDetailDialog
          open={showClaimDetail}
          onClose={() => {
            setShowClaimDetail(false);
            setSelectedClaim(null);
          }}
          claim={selectedClaim}
          onReassign={() => {
            setShowClaimDetail(false);
            setSelectedClaims([selectedClaim.id]);
            setShowReassignDialog(true);
          }}
        />
      )}

      <ReassignClaimsDialog
        open={showReassignDialog}
        onClose={() => {
          setShowReassignDialog(false);
          setSelectedClaims([]);
        }}
        claimIds={selectedClaims}
        officers={officers}
        onReassign={(officerId, reason) => {
          // Update claim assignments in local state (A5 fix)
          const officer = officers.find(o => o.id === officerId);
          setClaims(prev =>
            prev.map(claim =>
              selectedClaims.includes(claim.id)
                ? {
                    ...claim,
                    assignedOfficerId: officerId,
                    assignedOfficer: officer?.name || officerId,
                    updatedAt: new Date().toISOString(),
                    reassignmentHistory: [
                      ...claim.reassignmentHistory,
                      {
                        id: `RSN-${Date.now()}`,
                        fromOfficerId: claim.assignedOfficerId,
                        fromOfficerName: claim.assignedOfficer,
                        toOfficerId: officerId,
                        toOfficerName: officer?.name || officerId,
                        reason,
                        reassignedBy: 'Supervisor',
                        timestamp: new Date().toISOString(),
                      },
                    ],
                  }
                : claim
            )
          );
          setShowReassignDialog(false);
          setSelectedClaims([]);
        }}
      />
    </div>
  );
}
