import { useState } from 'react';
import {
  Inbox,
  Send,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Textarea } from '@/app/components/ui/textarea';
import { Label } from '@/app/components/ui/label';
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import type { IncidentTransferRequest, IncidentPriority } from '@/app/types/tenantRelationships';

// Known partner organisations (in production this would come from the tenant relationships API)
const PARTNER_ORGS = [
  { id: 'TENNT-ZH001', name: 'Harare City EMS' },
  { id: 'TENNT-ZH002', name: 'Parirenyatwa Hospital EMS' },
  { id: 'TENNT-ZB001', name: 'Bulawayo City Ambulance' },
  { id: 'TENNT-ZM001', name: 'Mutare General EMS' },
  { id: 'TENNT-ZG001', name: 'Gweru District EMS' },
];

const INCIDENT_TYPES = [
  'Road Traffic Accident',
  'Cardiac Emergency',
  'Respiratory Distress',
  'Trauma',
  'Obstetric Emergency',
  'Paediatric Emergency',
  'Poisoning/Overdose',
  'Burns',
  'Drowning',
  'Other Medical',
];

export function TransferRequestsInbox() {
  // ---------- Inbox state ----------
  const [showResponseDialog, setShowResponseDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<IncidentTransferRequest | null>(null);
  const [responseType, setResponseType] = useState<'accept' | 'decline' | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const [inboundRequests, setInboundRequests] = useState<IncidentTransferRequest[]>([]);

  // ---------- Outbox state ----------
  const [outboundRequests, setOutboundRequests] = useState<IncidentTransferRequest[]>([]);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [sendForm, setSendForm] = useState({
    receivingOrgId: '',
    incidentId: '',
    incidentType: '',
    priority: 'high' as IncidentPriority,
    locationAddress: '',
    patientSummary: '',
  });

  // ---------- Helpers ----------
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high':     return 'bg-orange-600 text-white';
      case 'medium':   return 'bg-yellow-600 text-white';
      case 'low':      return 'bg-blue-600 text-white';
      default:         return 'bg-gray-600 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':  return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'accepted': return 'bg-green-100 text-green-800 border-green-300';
      case 'declined': return 'bg-red-100 text-red-800 border-red-300';
      case 'expired':  return 'bg-gray-100 text-gray-800 border-gray-300';
      default:         return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTimeRemaining = (expiresAt: string) => {
    const diffMs = new Date(expiresAt).getTime() - Date.now();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins <= 0) return 'Expired';
    if (diffMins < 60) return `${diffMins} min remaining`;
    return `${Math.floor(diffMins / 60)}h ${diffMins % 60}m remaining`;
  };

  // ---------- Inbox actions ----------
  const handleResponse = () => {
    if (!selectedRequest || !responseType) return;
    setInboundRequests(prev => prev.map(req =>
      req.id === selectedRequest.id
        ? {
            ...req,
            status: responseType === 'accept' ? ('accepted' as const) : ('declined' as const),
            respondedAt: new Date().toISOString(),
            respondedBy: 'DISP-001',
            respondedByName: 'Dispatcher',
            declineReason: responseType === 'decline' ? declineReason : undefined,
          }
        : req
    ));
    setShowResponseDialog(false);
    setSelectedRequest(null);
    setResponseType(null);
    setDeclineReason('');
  };

  // ---------- Send actions ----------
  const handleSend = () => {
    const partner = PARTNER_ORGS.find(p => p.id === sendForm.receivingOrgId);
    if (!partner) return;

    const now = new Date();
    const newRequest: IncidentTransferRequest = {
      id: `TRF-${String(Date.now()).slice(-6)}`,
      originTenantId: 'MARS-HQ',
      originTenantName: 'MARS EMS',
      receivingTenantId: partner.id,
      receivingTenantName: partner.name,
      payload: {
        incidentId: sendForm.incidentId || `INC-${String(Date.now()).slice(-4)}`,
        incidentType: sendForm.incidentType,
        priority: sendForm.priority,
        location: {
          address: sendForm.locationAddress,
          coordinates: { lat: -17.8292, lng: 31.0522 }, // Default Harare coords
        },
        timeCreated: now.toISOString(),
        patientSummary: sendForm.patientSummary,
      },
      status: 'pending',
      requestedAt: now.toISOString(),
      requestedBy: 'DISP-001',
      requestedByName: 'Dispatcher',
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000).toISOString(), // 30 min expiry
    };

    setOutboundRequests(prev => [newRequest, ...prev]);
    setShowSendDialog(false);
    setSendForm({
      receivingOrgId: '',
      incidentId: '',
      incidentType: '',
      priority: 'high',
      locationAddress: '',
      patientSummary: '',
    });
  };

  const isSendFormValid =
    sendForm.receivingOrgId &&
    sendForm.incidentType &&
    sendForm.locationAddress &&
    sendForm.patientSummary;

  const pendingInbound = inboundRequests.filter(r => r.status === 'pending');
  const respondedInbound = inboundRequests.filter(r => r.status !== 'pending');

  // ---------- Sub-components ----------
  const InboundRequestCard = ({ request }: { request: IncidentTransferRequest }) => (
    <Card className="border-l-4 border-l-orange-500 hover:shadow-lg transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Inbox className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-xs">{request.id}</Badge>
                <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                <Badge className={getPriorityColor(request.payload.priority)}>
                  {request.payload.priority.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm text-gray-600">
                From <span className="font-semibold">{request.originTenantName}</span>
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-orange-600 font-semibold">
              <Clock className="h-4 w-4" />
              <span className="text-sm">{getTimeRemaining(request.expiresAt)}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {new Date(request.requestedAt).toLocaleString()}
            </p>
          </div>
        </div>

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
              <MapPin className="h-3 w-3" /> Location
            </p>
            <p className="text-sm font-semibold">{request.payload.location.address}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-600 mb-1">Patient Summary</p>
            <p className="text-sm text-gray-900">{request.payload.patientSummary}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 mb-1">Requested By</p>
            <p className="text-sm font-semibold">{request.requestedByName}</p>
          </div>
        </div>

        {request.status === 'pending' && (
          <div className="flex gap-3">
            <Button
              onClick={() => { setSelectedRequest(request); setResponseType('accept'); setShowResponseDialog(true); }}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Accept Transfer
            </Button>
            <Button
              onClick={() => { setSelectedRequest(request); setResponseType('decline'); setShowResponseDialog(true); }}
              variant="outline"
              className="flex-1 text-red-600 hover:bg-red-50"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Decline
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const OutboundRequestCard = ({ request }: { request: IncidentTransferRequest }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              request.status === 'accepted' ? 'bg-green-100' :
              request.status === 'declined' ? 'bg-red-100' : 'bg-orange-100'
            }`}>
              <Send className={`h-4 w-4 ${
                request.status === 'accepted' ? 'text-green-600' :
                request.status === 'declined' ? 'text-red-600' : 'text-orange-600'
              }`} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="font-semibold text-sm">{request.id}</p>
                <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                <Badge className={getPriorityColor(request.payload.priority)}>
                  {request.payload.priority.toUpperCase()}
                </Badge>
              </div>
              <p className="text-xs text-gray-600">
                To <span className="font-semibold">{request.receivingTenantName}</span> &bull; {request.payload.incidentType}
              </p>
              <p className="text-xs text-gray-500">{request.payload.location.address}</p>
            </div>
          </div>
          <div className="text-right">
            {request.status === 'pending' ? (
              <p className="text-xs text-orange-600 font-medium">{getTimeRemaining(request.expiresAt)}</p>
            ) : (
              <p className="text-xs text-gray-600">
                {request.status === 'accepted' ? 'Accepted' : 'Declined'}
              </p>
            )}
            <p className="text-xs text-gray-500">{new Date(request.requestedAt).toLocaleString()}</p>
          </div>
        </div>
        {request.declineReason && (
          <div className="mt-3 p-2 bg-red-50 rounded text-xs text-red-700">
            <span className="font-semibold">Decline reason:</span> {request.declineReason}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Inbox className="h-6 w-6" />
            Transfer Requests
          </h1>
          <p className="text-gray-600 mt-1">Send and respond to incident transfer requests with partner organisations</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-orange-100 text-orange-800 border-orange-300 px-4 py-2 text-base">
            {pendingInbound.length} Pending
          </Badge>
          <Button className="bg-red-600 hover:bg-red-700" onClick={() => setShowSendDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Send Transfer Request
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="inbox">
        <TabsList>
          <TabsTrigger value="inbox">
            <Inbox className="h-4 w-4 mr-2" />
            Inbox ({inboundRequests.length})
          </TabsTrigger>
          <TabsTrigger value="outbox">
            <Send className="h-4 w-4 mr-2" />
            Sent ({outboundRequests.length})
          </TabsTrigger>
        </TabsList>

        {/* INBOX TAB */}
        <TabsContent value="inbox" className="mt-6 space-y-6">
          {/* Pending */}
          <div>
            <h2 className="text-lg font-semibold mb-4">Pending Requests</h2>
            {pendingInbound.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center text-gray-500">
                  <Inbox className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                  <p>No pending transfer requests</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingInbound.map(r => <InboundRequestCard key={r.id} request={r} />)}
              </div>
            )}
          </div>

          {/* Responded */}
          {respondedInbound.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Recent Responses</h2>
              <div className="space-y-3">
                {respondedInbound.map(r => (
                  <Card key={r.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${r.status === 'accepted' ? 'bg-green-100' : 'bg-red-100'}`}>
                            {r.status === 'accepted'
                              ? <CheckCircle2 className="h-4 w-4 text-green-600" />
                              : <XCircle className="h-4 w-4 text-red-600" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-sm">{r.payload.incidentId}</p>
                              <Badge className={getStatusColor(r.status)}>{r.status}</Badge>
                            </div>
                            <p className="text-xs text-gray-600">
                              From {r.originTenantName} &bull; {r.payload.incidentType}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-600">
                            {r.status === 'accepted' ? 'Accepted' : 'Declined'} by {r.respondedByName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {r.respondedAt && new Date(r.respondedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* OUTBOX TAB */}
        <TabsContent value="outbox" className="mt-6">
          {outboundRequests.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center text-gray-500">
                <Send className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p className="mb-4">No transfer requests sent yet</p>
                <Button className="bg-red-600 hover:bg-red-700" onClick={() => setShowSendDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Send Transfer Request
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {outboundRequests.map(r => <OutboundRequestCard key={r.id} request={r} />)}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ── Accept / Decline Dialog ── */}
      <Dialog open={showResponseDialog} onOpenChange={setShowResponseDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {responseType === 'accept' ? (
                <><CheckCircle2 className="h-5 w-5 text-green-600" /> Accept Incident Transfer</>
              ) : (
                <><XCircle className="h-5 w-5 text-red-600" /> Decline Incident Transfer</>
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
                        By accepting, your organisation will take full ownership of this incident including:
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
                      {selectedRequest.payload.incidentId} — {selectedRequest.payload.incidentType}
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
                        The requesting organisation will be notified immediately.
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
            <Button variant="outline" onClick={() => { setShowResponseDialog(false); setSelectedRequest(null); setResponseType(null); setDeclineReason(''); }}>
              Cancel
            </Button>
            <Button
              onClick={handleResponse}
              className={responseType === 'accept' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
              disabled={responseType === 'decline' && !declineReason}
            >
              {responseType === 'accept' ? (
                <><CheckCircle2 className="h-4 w-4 mr-2" />Confirm Accept</>
              ) : (
                <><XCircle className="h-4 w-4 mr-2" />Confirm Decline</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Send Transfer Request Dialog ── */}
      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-red-600" />
              Send Transfer Request
            </DialogTitle>
            <DialogDescription>
              Request a partner organisation to take ownership of an incident
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-2">
            {/* Receiving org */}
            <div>
              <Label htmlFor="receivingOrg">Transfer To *</Label>
              <Select
                value={sendForm.receivingOrgId}
                onValueChange={(v) => setSendForm(f => ({ ...f, receivingOrgId: v }))}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select partner organisation..." />
                </SelectTrigger>
                <SelectContent>
                  {PARTNER_ORGS.map(org => (
                    <SelectItem key={org.id} value={org.id}>{org.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Incident ID (optional) */}
            <div>
              <Label htmlFor="incidentId">Incident ID (optional)</Label>
              <Input
                id="incidentId"
                className="mt-1.5"
                placeholder="e.g., INC-001 — leave blank to auto-generate"
                value={sendForm.incidentId}
                onChange={(e) => setSendForm(f => ({ ...f, incidentId: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Incident type */}
              <div className="col-span-2">
                <Label>Incident Type *</Label>
                <Select
                  value={sendForm.incidentType}
                  onValueChange={(v) => setSendForm(f => ({ ...f, incidentType: v }))}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Select type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {INCIDENT_TYPES.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Priority */}
              <div className="col-span-2">
                <Label>Priority *</Label>
                <Select
                  value={sendForm.priority}
                  onValueChange={(v) => setSendForm(f => ({ ...f, priority: v as IncidentPriority }))}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Location */}
            <div>
              <Label htmlFor="locationAddress">Location / Address *</Label>
              <Input
                id="locationAddress"
                className="mt-1.5"
                placeholder="e.g., 12 Samora Machel Ave, Harare"
                value={sendForm.locationAddress}
                onChange={(e) => setSendForm(f => ({ ...f, locationAddress: e.target.value }))}
              />
            </div>

            {/* Patient summary */}
            <div>
              <Label htmlFor="patientSummary">Patient Summary *</Label>
              <Textarea
                id="patientSummary"
                className="mt-1.5"
                placeholder="Brief non-PII patient description and chief complaint..."
                value={sendForm.patientSummary}
                onChange={(e) => setSendForm(f => ({ ...f, patientSummary: e.target.value }))}
                rows={3}
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-700">
                <strong>Note:</strong> The partner organisation will have 30 minutes to accept or decline.
                You will be notified of their response in the Sent tab.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSendDialog(false)}>Cancel</Button>
            <Button
              onClick={handleSend}
              className="bg-red-600 hover:bg-red-700"
              disabled={!isSendFormValid}
            >
              <Send className="h-4 w-4 mr-2" />
              Send Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
