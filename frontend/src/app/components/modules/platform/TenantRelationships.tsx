import { useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Settings,
  Eye,
  Ban,
  Power,
  Trash2,
  MapPin,
  AlertTriangle,
  Users,
  Send,
  Globe,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/components/ui/card';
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
import { CreateRelationshipDialog } from './CreateRelationshipDialog';
import { ConfigureRelationshipDialog } from './ConfigureRelationshipDialog';
import type { TenantRelationship, RelationshipStatus } from '@/app/types/tenantRelationships';

export function TenantRelationships() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [selectedRelationship, setSelectedRelationship] = useState<TenantRelationship | null>(null);

  const [relationships, setRelationships] = useState<TenantRelationship[]>([
    {
      id: 'REL-001',
      initiatorTenantId: 'MARS-001',
      initiatorTenantName: 'MARS EMS Zimbabwe',
      recipientTenantId: 'SWIFT-001',
      recipientTenantName: 'SwiftResponse Kenya',
      status: 'active',
      scope: {
        incidentTransferAllowed: true,
        allowedPriorities: ['critical', 'high'],
        geographicConstraints: {
          maxDistanceKm: 50,
          allowedRegions: ['Harare', 'Nairobi Border'],
        },
        maxTransfersPerDay: 10,
      },
      createdAt: '2025-12-01',
      activatedAt: '2025-12-01',
      createdBy: 'Platform Admin',
      notes: 'Cross-border mutual aid agreement',
    },
    {
      id: 'REL-002',
      initiatorTenantId: 'MARS-001',
      initiatorTenantName: 'MARS EMS Zimbabwe',
      recipientTenantId: 'LIFE-001',
      recipientTenantName: 'LifeCare South Africa',
      status: 'pending',
      scope: {
        incidentTransferAllowed: true,
        allowedPriorities: ['critical', 'high', 'medium'],
        geographicConstraints: {
          maxDistanceKm: 100,
          allowedRegions: ['All'],
        },
        maxTransfersPerDay: 15,
      },
      createdAt: '2026-01-18',
      createdBy: 'Platform Admin',
      notes: 'Pending approval from LifeCare',
    },
    {
      id: 'REL-003',
      initiatorTenantId: 'RAPID-001',
      initiatorTenantName: 'RapidMed Nigeria',
      recipientTenantId: 'MARS-001',
      recipientTenantName: 'MARS EMS Zimbabwe',
      status: 'active',
      scope: {
        incidentTransferAllowed: true,
        allowedPriorities: ['critical'],
        geographicConstraints: {
          maxDistanceKm: 30,
          allowedRegions: ['Lagos', 'Harare'],
        },
        maxTransfersPerDay: 5,
      },
      createdAt: '2025-11-15',
      activatedAt: '2025-11-16',
      createdBy: 'RapidMed Admin',
      notes: 'Critical incidents only',
    },
    {
      id: 'REL-004',
      initiatorTenantId: 'MARS-001',
      initiatorTenantName: 'MARS EMS Zimbabwe',
      recipientTenantId: 'CITY-001',
      recipientTenantName: 'CityAmbulance Ghana',
      status: 'suspended',
      scope: {
        incidentTransferAllowed: false,
        allowedPriorities: [],
        geographicConstraints: {
          maxDistanceKm: 0,
          allowedRegions: [],
        },
      },
      createdAt: '2025-10-01',
      activatedAt: '2025-10-01',
      suspendedAt: '2026-01-05',
      createdBy: 'Platform Admin',
      notes: 'Suspended due to payment issues',
    },
  ]);

  const filteredRelationships = relationships.filter(rel => {
    const matchesSearch =
      rel.initiatorTenantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rel.recipientTenantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rel.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' || rel.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: RelationshipStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'suspended':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'terminated':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusIcon = (status: RelationshipStatus) => {
    switch (status) {
      case 'active':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'suspended':
        return <AlertCircle className="h-4 w-4" />;
      case 'terminated':
        return <XCircle className="h-4 w-4" />;
    }
  };

  const handleActivate = (relId: string) => {
    setRelationships(relationships.map(rel =>
      rel.id === relId
        ? { ...rel, status: 'active' as const, activatedAt: new Date().toISOString() }
        : rel
    ));
  };

  const handleSuspend = (relId: string) => {
    setRelationships(relationships.map(rel =>
      rel.id === relId
        ? { ...rel, status: 'suspended' as const, suspendedAt: new Date().toISOString() }
        : rel
    ));
  };

  const handleTerminate = (relId: string) => {
    if (confirm('Are you sure you want to terminate this relationship? This action cannot be undone.')) {
      setRelationships(relationships.map(rel =>
        rel.id === relId
          ? { ...rel, status: 'terminated' as const, terminatedAt: new Date().toISOString() }
          : rel
      ));
    }
  };

  const handleCreateRelationship = (relData: Partial<TenantRelationship>) => {
    const newRelationship: TenantRelationship = {
      id: `REL-${String(relationships.length + 1).padStart(3, '0')}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
      createdBy: 'Platform Admin',
      ...relData as TenantRelationship,
    };
    setRelationships([...relationships, newRelationship]);
    setShowCreateDialog(false);
  };

  const handleUpdateRelationship = (relData: Partial<TenantRelationship>) => {
    if (!selectedRelationship) return;
    setRelationships(relationships.map(rel =>
      rel.id === selectedRelationship.id ? { ...rel, ...relData } : rel
    ));
    setShowConfigDialog(false);
    setSelectedRelationship(null);
  };

  const stats = {
    total: relationships.length,
    active: relationships.filter(r => r.status === 'active').length,
    pending: relationships.filter(r => r.status === 'pending').length,
    suspended: relationships.filter(r => r.status === 'suspended').length,
  };

  return (
    <div className="p-6 space-y-6 bg-gradient-to-br from-slate-50 to-slate-100 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tenant Relationships</h1>
          <p className="text-gray-600 mt-1">Manage mutual-aid partnerships and incident transfer agreements</p>
        </div>
        <Button
          onClick={() => setShowCreateDialog(true)}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Relationship
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Relationships</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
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

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Suspended</p>
                <p className="text-2xl font-bold text-orange-600">{stats.suspended}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search relationships..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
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
                variant={filterStatus === 'pending' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('pending')}
              >
                Pending
              </Button>
              <Button
                variant={filterStatus === 'suspended' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterStatus('suspended')}
              >
                Suspended
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Relationships List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredRelationships.map((rel) => (
          <Card key={rel.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <Badge variant="outline" className="text-xs">{rel.id}</Badge>
                    <Badge className={getStatusColor(rel.status)}>
                      {getStatusIcon(rel.status)}
                      <span className="ml-1">{rel.status}</span>
                    </Badge>
                    {rel.scope.incidentTransferAllowed && (
                      <Badge className="bg-blue-100 text-blue-800">
                        <Send className="h-3 w-3 mr-1" />
                        Transfer Enabled
                      </Badge>
                    )}
                  </div>

                  {/* Tenant Relationship */}
                  <div className="flex items-center gap-4 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Building2 className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{rel.initiatorTenantName}</p>
                        <p className="text-xs text-gray-500">Initiator</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-gray-400">
                      <div className="h-px w-8 bg-gray-300" />
                      <Send className="h-4 w-4" />
                      <div className="h-px w-8 bg-gray-300" />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Building2 className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{rel.recipientTenantName}</p>
                        <p className="text-xs text-gray-500">Recipient</p>
                      </div>
                    </div>
                  </div>

                  {/* Scope Details */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Allowed Priorities</p>
                      <div className="flex flex-wrap gap-1">
                        {rel.scope.allowedPriorities.map(priority => (
                          <Badge key={priority} variant="outline" className="text-xs capitalize">
                            {priority}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Max Distance</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {rel.scope.geographicConstraints.maxDistanceKm} km
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Max Transfers/Day</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {rel.scope.maxTransfersPerDay || 'Unlimited'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Created</p>
                      <p className="text-sm font-semibold text-gray-900">{rel.createdAt}</p>
                    </div>
                  </div>

                  {/* Notes */}
                  {rel.notes && (
                    <div className="mt-3 text-sm text-gray-600 italic">
                      "{rel.notes}"
                    </div>
                  )}
                </div>

                {/* Actions */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => {
                      setSelectedRelationship(rel);
                      setShowConfigDialog(true);
                    }}>
                      <Settings className="h-4 w-4 mr-2" />
                      Configure Scope
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {rel.status === 'pending' && (
                      <DropdownMenuItem onClick={() => handleActivate(rel.id)}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Approve & Activate
                      </DropdownMenuItem>
                    )}
                    {rel.status === 'active' && (
                      <DropdownMenuItem onClick={() => handleSuspend(rel.id)}>
                        <Ban className="h-4 w-4 mr-2" />
                        Suspend
                      </DropdownMenuItem>
                    )}
                    {rel.status === 'suspended' && (
                      <DropdownMenuItem onClick={() => handleActivate(rel.id)}>
                        <Power className="h-4 w-4 mr-2" />
                        Reactivate
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => handleTerminate(rel.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Terminate
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialogs */}
      <CreateRelationshipDialog
        open={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onCreate={handleCreateRelationship}
      />

      {selectedRelationship && (
        <ConfigureRelationshipDialog
          open={showConfigDialog}
          onClose={() => {
            setShowConfigDialog(false);
            setSelectedRelationship(null);
          }}
          relationship={selectedRelationship}
          onUpdate={handleUpdateRelationship}
        />
      )}
    </div>
  );
}
