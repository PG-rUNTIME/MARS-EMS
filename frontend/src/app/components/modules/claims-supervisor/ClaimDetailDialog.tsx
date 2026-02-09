import {
  ClipboardList,
  User,
  DollarSign,
  Calendar,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent } from '@/app/components/ui/card';
import type { Claim, ClaimStatus, SLAStatus } from '@/app/types/claimsSupervisor';

interface ClaimDetailDialogProps {
  open: boolean;
  onClose: () => void;
  claim: Claim;
  onReassign: () => void;
}

export function ClaimDetailDialog({ open, onClose, claim, onReassign }: ClaimDetailDialogProps) {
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
    if (days === 0) return `${remainingHours} hours`;
    if (remainingHours === 0) return `${days} days`;
    return `${days} days ${remainingHours} hours`;
  };

  // Mock timeline data
  const timeline = [
    {
      id: '1',
      action: 'Claim Created',
      description: 'Claim initiated for incident',
      performedBy: claim.assignedOfficer,
      timestamp: claim.createdAt,
    },
    {
      id: '2',
      action: 'Status Changed',
      description: `Status updated to ${claim.status}`,
      performedBy: claim.assignedOfficer,
      timestamp: claim.updatedAt,
    },
  ];

  if (claim.submittedAt) {
    timeline.push({
      id: '3',
      action: 'Claim Submitted',
      description: 'Claim submitted to medical aid provider',
      performedBy: claim.assignedOfficer,
      timestamp: claim.submittedAt,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-blue-600" />
            Claim Details - Supervisor View
          </DialogTitle>
          <DialogDescription>
            {claim.id} • Read-only oversight
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Status Bar */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-4">
              <Badge className={getStatusColor(claim.status)} variant="outline">
                {claim.status.replace('-', ' ').toUpperCase()}
              </Badge>
              <Badge className={getSLAColor(claim.slaStatus)} variant="outline">
                SLA: {claim.slaStatus.toUpperCase()}
              </Badge>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Time in System</p>
              <p className="text-lg font-bold text-gray-900">{formatTimeInSystem(claim.timeInSystem)}</p>
            </div>
          </div>

          {/* SLA Warning */}
          {claim.slaStatus !== 'compliant' && (
            <div className={`p-4 rounded-lg border ${
              claim.slaStatus === 'breached'
                ? 'bg-red-50 border-red-200'
                : 'bg-orange-50 border-orange-200'
            }`}>
              <div className="flex items-start gap-2">
                <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                  claim.slaStatus === 'breached' ? 'text-red-600' : 'text-orange-600'
                }`} />
                <div>
                  <h4 className={`font-semibold ${
                    claim.slaStatus === 'breached' ? 'text-red-900' : 'text-orange-900'
                  }`}>
                    {claim.slaStatus === 'breached' ? 'SLA Breach' : 'SLA At Risk'}
                  </h4>
                  <p className={`text-sm mt-1 ${
                    claim.slaStatus === 'breached' ? 'text-red-700' : 'text-orange-700'
                  }`}>
                    {claim.slaStatus === 'breached'
                      ? `This claim has exceeded the SLA deadline (${new Date(claim.slaDueDate).toLocaleString()})`
                      : `This claim is approaching the SLA deadline (${new Date(claim.slaDueDate).toLocaleString()})`
                    }
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Claim Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold mb-4">Patient & Incident</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-600">Patient Name</p>
                    <p className="text-sm font-semibold">{claim.patientName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Incident ID</p>
                    <p className="text-sm font-semibold">{claim.incidentId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Claim Amount</p>
                    <p className="text-lg font-bold text-green-600">
                      ${claim.claimAmount.toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold mb-4">Medical Aid Details</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-600">Provider</p>
                    <p className="text-sm font-semibold">{claim.medicalAidProvider}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Membership Number</p>
                    <p className="text-sm font-semibold font-mono">{claim.membershipNumber}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Assignment Information */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold mb-2">Current Assignment</h3>
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-gray-400" />
                    <div>
                      <p className="font-semibold text-gray-900">{claim.assignedOfficer}</p>
                      <p className="text-xs text-gray-600">{claim.assignedOfficerId}</p>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={onReassign}
                  variant="outline"
                  className="text-blue-600 hover:bg-blue-50"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reassign
                </Button>
              </div>

              {claim.reassignmentHistory.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <h4 className="text-sm font-semibold mb-2">Reassignment History</h4>
                  <div className="space-y-2">
                    {claim.reassignmentHistory.map(reassignment => (
                      <div key={reassignment.id} className="text-xs p-2 bg-gray-50 rounded">
                        <p>
                          <span className="font-semibold">{reassignment.fromOfficer}</span>
                          {' → '}
                          <span className="font-semibold">{reassignment.toOfficer}</span>
                        </p>
                        <p className="text-gray-600 mt-1">{reassignment.reason}</p>
                        <p className="text-gray-500 mt-1">
                          By {reassignment.reassignedBy} on {new Date(reassignment.timestamp).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timing Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-xs text-gray-600">Time in System</p>
                    <p className="text-lg font-bold text-gray-900">
                      {formatTimeInSystem(claim.timeInSystem)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="text-xs text-gray-600">Time in Current Status</p>
                    <p className="text-lg font-bold text-gray-900">
                      {formatTimeInSystem(claim.timeInCurrentStatus)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-xs text-gray-600">SLA Due Date</p>
                    <p className="text-sm font-bold text-gray-900">
                      {new Date(claim.slaDueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Claim Timeline */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Claim Timeline</h3>
              <div className="space-y-4">
                {timeline.map((event, index) => (
                  <div key={event.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        index === 0 ? 'bg-blue-100' : 'bg-gray-100'
                      }`}>
                        {index === 0 ? (
                          <CheckCircle2 className="h-4 w-4 text-blue-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-gray-600" />
                        )}
                      </div>
                      {index < timeline.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-200 mt-2" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-900">{event.action}</h4>
                          <p className="text-sm text-gray-600 mt-1">{event.description}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            By {event.performedBy}
                          </p>
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(event.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Supervisor Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900">Supervisor View</h4>
                <p className="text-sm text-blue-700 mt-1">
                  You are viewing this claim in read-only mode. To make changes, reassign the claim
                  to yourself or use the reassignment function to delegate to another officer.
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={onReassign}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reassign Claim
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
