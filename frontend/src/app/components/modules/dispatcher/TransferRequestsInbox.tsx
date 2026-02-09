import { useState } from 'react';
import {
  Inbox,
  Building2,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  Eye,
  Calendar,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Textarea } from '@/app/components/ui/textarea';
import { Label } from '@/app/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import type { IncidentTransferRequest } from '@/app/types/tenantRelationships';

export function TransferRequestsInbox() {
  const [showResponseDialog, setShowResponseDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<IncidentTransferRequest | null>(null);
  const [responseType, setResponseType] = useState<'accept' | 'decline' | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const [transferRequests, setTransferRequests] = useState<IncidentTransferRequest[]>([
    {
      id: 'TR-001',
      originTenantId: 'SWIFT-001',
      originTenantName: 'SwiftResponse Kenya',
      receivingTenantId: 'MARS-001',
      receivingTenantName: 'MARS EMS Zimbabwe',
      payload: {
        incidentId: 'INC-2024-1234',
        incidentType: 'Cardiac Arrest',
        priority: 'critical',
        location: {
          address: '123 Main Street, Nairobi, Kenya',
          coordinates: { lat: -1.2921, lng: 36.8219 },
        },
        timeCreated: '2026-01-19T14:32:00Z',
        patientSummary: 'Adult male, 55y, suspected myocardial infarction, unconscious, CPR in progress',
        estimatedResponseTime: '15 minutes',
      },
      status: 'pending',
      requestedAt: '2026-01-19T14:35:00Z',
      requestedBy: 'DISP-SWIFT-01',
      requestedByName: 'Sarah Kimani',
      expiresAt: '2026-01-19T15:05:00Z',
    },
    {
      id: 'TR-002',
      originTenantId: 'RAPID-001',
      originTenantName: 'RapidMed Nigeria',
      receivingTenantId: 'MARS-001',
      receivingTenantName: 'MARS EMS Zimbabwe',
      payload: {
        incidentId: 'INC-2024-5678',
        incidentType: 'Severe Trauma',
        priority: 'high',
        location: {
          address: '456 Lagos Road, Victoria Island, Lagos',
          coordinates: { lat: 6.4281, lng: 3.4219 },
        },
        timeCreated: '2026-01-19T13:15:00Z',
        patientSummary: 'Female, 32y, motor vehicle accident, multiple injuries, conscious',
        estimatedResponseTime: '20 minutes',
      },
      status: 'pending',
      requestedAt: '2026-01-19T13:20:00Z',
      requestedBy: 'DISP-RAPID-03',
      requestedByName: 'Chinedu Okafor',
      expiresAt: '2026-01-19T13:50:00Z',
    },
  ]);

  const handleResponse = () => {
    if (!selectedRequest || !responseType) return;

    const updatedRequests = transferRequests.map(req => {
      if (req.id === selectedRequest.id) {
        return {
          ...req,
          status: responseType === 'accept' ? ('accepted' as const) : ('declined' as const),
          respondedAt: new Date().toISOString(),
          respondedBy: 'DISP-001',
          respondedByName: 'Michael Banda',
          declineReason: responseType === 'decline' ? declineReason : undefined,
        };
      }
      return req;
    });

    setTransferRequests(updatedRequests);
    setShowResponseDialog(false);
    setSelectedRequest(null);
    setResponseType(null);
    setDeclineReason('');
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-600 text-white';
      case 'high':
        return 'bg-orange-600 text-white';
      case 'medium':
        return 'bg-yellow-600 text-white';
      case 'low':
        return 'bg-blue-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'accepted':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'declined':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'expired':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins <= 0) return 'Expired';
    if (diffMins < 60) return `${diffMins} min remaining`;
    return `${Math.floor(diffMins / 60)}h ${diffMins % 60}m remaining`;
  };

  const pendingRequests = transferRequests.filter(req => req.status === 'pending');
  const respondedRequests = transferRequests.filter(req => req.status !== 'pending');

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Inbox className="h-6 w-6" />
            Transfer Requests
          </h1>
          <p className="text-gray-600 mt-1">Review and respond to incident transfer requests from partner organizations</p>
        </div>
        <Badge className="bg-orange-100 text-orange-800 border-orange-300 px-4 py-2 text-base">
          {pendingRequests.length} Pending
        </Badge>
      </div>

      {/* Pending Requests */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Pending Requests</h2>
        {pendingRequests.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-gray-500">
              <Inbox className="h-12 w-12 mx-auto mb-2 text-gray-400" />
              <p>No pending transfer requests</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {pendingRequests.map((request) => (
              <Card key={request.id} className="border-l-4 border-l-orange-500 hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Send className="h-5 w-5 text-orange-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">{request.id}</Badge>
                          <Badge className={getStatusColor(request.status)}>
                            {request.status}
                          </Badge>
                          <Badge className={getPriorityColor(request.payload.priority)}>
                            {request.payload.priority.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">
                          From <span className="font-semibold">{request.originTenantName}</span>
                        </p>
                      </div>
                    </div>

                    {/* Timer */}
                    <div className="text-right">
                      <div className="flex items-center gap-1 text-orange-600 font-semibold">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm">{getTimeRemaining(request.expiresAt)}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Requested {new Date(request.requestedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Incident Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg mb-4">
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Incident ID</p>
                      <p className="text-sm font-semibold">{request.payload.incidentId}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Type</p>
                      <p className="text-sm font-semibold">{request.payload.incidentType}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        Location
                      </p>
                      <p className="text-sm font-semibold">{request.payload.location.address}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-gray-600 mb-1">Patient Summary</p>
                      <p className="text-sm text-gray-900">{request.payload.patientSummary}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Time Created</p>
                      <p className="text-sm font-semibold">
                        {new Date(request.payload.timeCreated).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Requested By</p>
                      <p className="text-sm font-semibold">{request.requestedByName}</p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <Button
                      onClick={() => {
                        setSelectedRequest(request);
                        setResponseType('accept');
                        setShowResponseDialog(true);
                      }}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Accept Transfer
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedRequest(request);
                        setResponseType('decline');
                        setShowResponseDialog(true);
                      }}
                      variant="outline"
                      className="flex-1 text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Decline
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Responded Requests */}
      {respondedRequests.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-4">Recent Responses</h2>
          <div className="space-y-3">
            {respondedRequests.map((request) => (
              <Card key={request.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        request.status === 'accepted' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {request.status === 'accepted' ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-sm">{request.payload.incidentId}</p>
                          <Badge className={getStatusColor(request.status)}>
                            {request.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-600">
                          From {request.originTenantName} • {request.payload.incidentType}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-600">
                        {request.status === 'accepted' ? 'Accepted' : 'Declined'} by {request.respondedByName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {request.respondedAt && new Date(request.respondedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Response Dialog */}
      <Dialog open={showResponseDialog} onOpenChange={setShowResponseDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {responseType === 'accept' ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  Accept Incident Transfer
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-600" />
                  Decline Incident Transfer
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {responseType === 'accept'
                ? 'Confirm that you want to accept this incident transfer'
                : 'Provide a reason for declining this transfer request'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-4">
            {responseType === 'accept' ? (
              <>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-green-900">Ownership Transfer</h4>
                      <p className="text-sm text-green-700 mt-1">
                        By accepting, your organization will take full ownership of this incident including:
                      </p>
                      <ul className="text-sm text-green-700 mt-2 space-y-1 list-disc list-inside">
                        <li>Ambulance dispatch and response</li>
                        <li>Patient care and documentation</li>
                        <li>Inventory usage tracking</li>
                        <li>Claims processing</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {selectedRequest && (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-2">Incident Summary</p>
                    <p className="text-sm font-semibold mb-1">
                      {selectedRequest.payload.incidentId} - {selectedRequest.payload.incidentType}
                    </p>
                    <p className="text-sm text-gray-700">{selectedRequest.payload.patientSummary}</p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-yellow-900">Decline Reason Required</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        The requesting organization will be notified immediately. Providing a reason helps
                        improve mutual aid coordination.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="declineReason">Reason for Decline *</Label>
                  <Textarea
                    id="declineReason"
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="e.g., All units currently deployed, No available paramedics..."
                    className="mt-1.5"
                    rows={3}
                  />
                </div>
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowResponseDialog(false);
                setSelectedRequest(null);
                setResponseType(null);
                setDeclineReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleResponse}
              className={responseType === 'accept' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
              disabled={responseType === 'decline' && !declineReason}
            >
              {responseType === 'accept' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Confirm Accept
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 mr-2" />
                  Confirm Decline
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
