import { DollarSign, FileText, CheckCircle2, AlertCircle, Clock, Plus, Search, MapPin, Activity, Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { claims as initialClaims, dashboardStats, incidents, type Claim, type Incident, type ClaimStatus } from '@/app/utils/mockData';
import { PatientCareReportGenerator } from './PatientCareReportGenerator';
import { useRole } from '@/app/contexts/RoleContext';
import { useAppState } from '@/app/contexts/AppStateContext';
import { ClaimsSupervisorDashboard } from './claims-supervisor/ClaimsSupervisorDashboard';
import { ClaimsMasterList } from './claims-supervisor/ClaimsMasterList';

export function Claims() {
  const { currentUser } = useRole();
  
  // If user is a claims supervisor, show supervisor dashboard
  if (currentUser?.role === 'claims-supervisor') {
    return (
      <Tabs defaultValue="dashboard" className="h-full">
        <div className="border-b bg-white px-6">
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="claims-list">All Claims</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="dashboard" className="m-0">
          <ClaimsSupervisorDashboard />
        </TabsContent>
        <TabsContent value="claims-list" className="m-0">
          <ClaimsMasterList />
        </TabsContent>
      </Tabs>
    );
  }
  
  // Regular Claims Officer view
  const { incidents: appIncidents, submittedPCRs, getPCRForIncident } = useAppState();
  const [claims, setClaims] = useState(initialClaims);
  const [showNewClaimDialog, setShowNewClaimDialog] = useState(false);
  const [showViewClaimDialog, setShowViewClaimDialog] = useState(false);
  const [showPCRGenerator, setShowPCRGenerator] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [incidentSearch, setIncidentSearch] = useState('');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  
  // Form state
  const [incidentId, setIncidentId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [membershipNumber, setMembershipNumber] = useState('');
  const [provider, setProvider] = useState<'Health 263' | 'Ecosure' | 'Corporate' | 'Self-Pay'>('Health 263');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  
  const resetForm = () => {
    setIncidentId('');
    setPatientName('');
    setMembershipNumber('');
    setProvider('Health 263');
    setAmount('');
    setNotes('');
    setIncidentSearch('');
    setSelectedIncident(null);
  };
  
  // Filter incidents — show completed ones first (those with PCRs)
  const allIncidents = appIncidents.length > 0 ? appIncidents : incidents;
  const filteredIncidents = allIncidents.filter(incident => 
    incident.id.toLowerCase().includes(incidentSearch.toLowerCase()) ||
    incident.type.toLowerCase().includes(incidentSearch.toLowerCase()) ||
    incident.location.address.toLowerCase().includes(incidentSearch.toLowerCase()) ||
    (incident.patientInfo.name && incident.patientInfo.name.toLowerCase().includes(incidentSearch.toLowerCase()))
  ).sort((a, b) => {
    // Completed incidents (with PCRs) sorted first
    const aPCR = getPCRForIncident(a.id);
    const bPCR = getPCRForIncident(b.id);
    if (aPCR && !bPCR) return -1;
    if (!aPCR && bPCR) return 1;
    return 0;
  });
  
  // Handle incident selection — auto-populate from PCR if available
  const handleIncidentSelect = (incident: Incident) => {
    setSelectedIncident(incident);
    setIncidentId(incident.id);
    setIncidentSearch('');

    // Try to pre-populate from submitted PCR data (driver → claims flow)
    const pcr = getPCRForIncident(incident.id);
    if (pcr) {
      setPatientName(pcr.patientName || incident.patientInfo.name || '');
      setMembershipNumber(pcr.membership || incident.patientInfo.membership || '');
    } else {
      if (incident.patientInfo.name) setPatientName(incident.patientInfo.name);
      if (incident.patientInfo.membership) setMembershipNumber(incident.patientInfo.membership);
    }
  };
  
  const handleCreateClaim = () => {
    const newClaim: Claim = {
      id: `CLM${(claims.length + 1).toString().padStart(3, '0')}`,
      incidentId: incidentId,
      patientName: patientName,
      membershipNumber: membershipNumber,
      provider: provider,
      amount: parseFloat(amount) || 0,
      status: 'draft',
      submittedDate: new Date().toISOString(),
      submittedBy: 'Current User',
      documents: [],
      notes: notes,
    };
    
    setClaims([newClaim, ...claims]);
    setShowNewClaimDialog(false);
    resetForm();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-600">Paid</Badge>;
      case 'approved':
        return <Badge className="bg-blue-600">Approved</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500">Pending</Badge>;
      case 'disputed':
        return <Badge variant="destructive">Disputed</Badge>;
      case 'rejected':
        return <Badge variant="outline" className="text-red-600">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const totalClaimsValue = claims.reduce((sum, claim) => sum + claim.amount, 0);
  const pendingClaimsValue = claims
    .filter(c => c.status === 'pending' || c.status === 'submitted')
    .reduce((sum, claim) => sum + claim.amount, 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Claims Processing</h1>
          <p className="text-gray-500 mt-1">Manage medical aid claims and billing</p>
        </div>
        <Button className="bg-red-600 hover:bg-red-700" onClick={() => setShowNewClaimDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Claim
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Claims</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{claims.length}</div>
            <p className="text-xs text-gray-500">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{dashboardStats.claimsPending}</div>
            <p className="text-xs text-gray-500">${pendingClaimsValue.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{dashboardStats.claimsApproved}</div>
            <p className="text-xs text-gray-500">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalClaimsValue.toLocaleString()}</div>
            <p className="text-xs text-gray-500">All pending claims</p>
          </CardContent>
        </Card>
      </div>

      {/* Claims Table */}
      <Card>
        <CardHeader>
          <CardTitle>Claims Overview</CardTitle>
          <CardDescription>All medical aid and billing claims</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All Claims</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="paid">Paid</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Claim ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Membership</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {claims.map((claim) => (
                    <TableRow key={claim.id}>
                      <TableCell className="font-medium">{claim.id}</TableCell>
                      <TableCell>{claim.patientName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{claim.provider}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{claim.membershipNumber}</TableCell>
                      <TableCell className="font-medium">${claim.amount.toFixed(2)}</TableCell>
                      <TableCell>{getStatusBadge(claim.status)}</TableCell>
                      <TableCell className="text-sm">
                        {new Date(claim.submittedDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => {
                          setSelectedClaim(claim);
                          setShowViewClaimDialog(true);
                        }}>View</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="pending">
              <div className="space-y-3">
                {claims.filter(c => c.status === 'pending' || c.status === 'submitted').map((claim) => (
                  <Card key={claim.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{claim.id} - {claim.patientName}</p>
                          <p className="text-sm text-gray-600">{claim.provider} • {claim.membershipNumber}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">${claim.amount.toFixed(2)}</p>
                          {getStatusBadge(claim.status)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="approved">
              <div className="text-center py-8 text-gray-500">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-2 text-green-600" />
                <p>Filter approved claims here</p>
              </div>
            </TabsContent>

            <TabsContent value="paid">
              <div className="text-center py-8 text-gray-500">
                <DollarSign className="h-12 w-12 mx-auto mb-2 text-blue-600" />
                <p>Filter paid claims here</p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Provider Integration Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Health 263</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-sm">Connected</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Last sync: 2 minutes ago</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Ecosure</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-sm">Connected</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">Last sync: 5 minutes ago</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Corporate Contracts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-sm">Active</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">15 active contracts</p>
          </CardContent>
        </Card>
      </div>

      {/* New Claim Dialog */}
      <Dialog open={showNewClaimDialog} onOpenChange={setShowNewClaimDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>New Claim</DialogTitle>
            <DialogDescription>
              Create a new claim for a patient.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {/* Searchable Incident Selector */}
            <div className="space-y-2">
              <Label htmlFor="incidentSearch">Incident ID</Label>
              
              {/* Selected Incident Display */}
              {selectedIncident ? (
                <div className="border rounded-lg p-3 bg-blue-50 border-blue-200">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{selectedIncident.id}</p>
                        <Badge variant="outline" className="text-xs">
                          {selectedIncident.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-700">
                        <Activity className="h-3 w-3 inline mr-1" />
                        {selectedIncident.type}
                      </p>
                      <p className="text-sm text-gray-600">
                        <MapPin className="h-3 w-3 inline mr-1" />
                        {selectedIncident.location.address}
                      </p>
                      {selectedIncident.patientInfo.name && (
                        <p className="text-xs text-gray-600">Patient: {selectedIncident.patientInfo.name}</p>
                      )}
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm"
                      onClick={() => {
                        setSelectedIncident(null);
                        setIncidentId('');
                      }}
                      className="text-xs"
                    >
                      Change
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Search Input */}
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="incidentSearch"
                      value={incidentSearch}
                      onChange={(e) => setIncidentSearch(e.target.value)}
                      placeholder="Search by Incident ID, type, or location..."
                      className="pl-9"
                    />
                  </div>
                  
                  {/* Search Results Dropdown */}
                  {incidentSearch && filteredIncidents.length > 0 && (
                    <div className="border rounded-lg max-h-64 overflow-y-auto bg-white shadow-lg">
                      {filteredIncidents.slice(0, 10).map((incident) => (
                        <button
                          key={incident.id}
                          type="button"
                          onClick={() => handleIncidentSelect(incident)}
                          className="w-full text-left p-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm">{incident.id}</p>
                              <Badge variant="outline" className="text-xs">
                                {incident.status.replace('_', ' ').toUpperCase()}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-700">
                              <Activity className="h-3 w-3 inline mr-1" />
                              {incident.type}
                            </p>
                            <p className="text-xs text-gray-600">
                              <MapPin className="h-3 w-3 inline mr-1" />
                              {incident.location.address}
                            </p>
                            {incident.patientInfo.name && (
                              <p className="text-xs text-gray-600">Patient: {incident.patientInfo.name}</p>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  
                  {/* No Results */}
                  {incidentSearch && filteredIncidents.length === 0 && (
                    <div className="border rounded-lg p-4 text-center text-sm text-gray-500">
                      No incidents found matching &quot;{incidentSearch}&quot;
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="patientName">Patient Name</Label>
              <Input 
                id="patientName" 
                value={patientName} 
                onChange={(e) => setPatientName(e.target.value)} 
                className="col-span-3"
                placeholder="Enter patient name"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="membershipNumber">Membership Number</Label>
              <Input 
                id="membershipNumber" 
                value={membershipNumber} 
                onChange={(e) => setMembershipNumber(e.target.value)} 
                className="col-span-3"
                placeholder="Enter membership number"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="provider">Provider</Label>
              <Select value={provider} onValueChange={(value: 'Health 263' | 'Ecosure' | 'Corporate' | 'Self-Pay') => setProvider(value)}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Health 263">Health 263</SelectItem>
                  <SelectItem value="Ecosure">Ecosure</SelectItem>
                  <SelectItem value="Corporate">Corporate</SelectItem>
                  <SelectItem value="Self-Pay">Self-Pay</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="col-span-3" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="col-span-3" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowNewClaimDialog(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleCreateClaim}>
              Create Claim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Claim Dialog */}
      <Dialog open={showViewClaimDialog} onOpenChange={setShowViewClaimDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Claim Details</DialogTitle>
            <DialogDescription>
              View and manage claim status
            </DialogDescription>
          </DialogHeader>
          {selectedClaim && (
            <div className="space-y-6 py-4">
              {/* Claim Header */}
              <div className="flex items-center justify-between pb-4 border-b">
                <div>
                  <h3 className="text-lg font-bold">{selectedClaim.id}</h3>
                  <p className="text-sm text-gray-500">Submitted {new Date(selectedClaim.submittedDate).toLocaleDateString()}</p>
                </div>
                {getStatusBadge(selectedClaim.status)}
              </div>

              {/* Patient Information */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-gray-700">Patient Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Patient Name</Label>
                    <p className="font-medium">{selectedClaim.patientName}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Membership Number</Label>
                    <p className="font-medium">{selectedClaim.membershipNumber}</p>
                  </div>
                </div>
              </div>

              {/* Claim Details */}
              <div className="space-y-3">
                <h4 className="font-semibold text-sm text-gray-700">Claim Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-gray-500">Incident ID</Label>
                    <p className="font-medium">{selectedClaim.incidentId}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Provider</Label>
                    <Badge variant="outline">{selectedClaim.provider}</Badge>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Amount</Label>
                    <p className="font-medium text-lg">${selectedClaim.amount.toFixed(2)}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Submitted By</Label>
                    <p className="font-medium">{selectedClaim.submittedBy}</p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedClaim.notes && (
                <div className="space-y-2">
                  <Label className="text-xs text-gray-500">Notes</Label>
                  <p className="text-sm bg-gray-50 p-3 rounded-lg">{selectedClaim.notes}</p>
                </div>
              )}

              {/* Documents */}
              {selectedClaim.documents && selectedClaim.documents.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs text-gray-500">Attached Documents</Label>
                  <div className="space-y-1">
                    {selectedClaim.documents.map((doc, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded">
                        <FileText className="h-4 w-4 text-gray-600" />
                        <span>{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Status Change Section */}
              <div className="space-y-3 pt-4 border-t">
                <h4 className="font-semibold text-sm text-gray-700">Update Status</h4>
                <div className="space-y-2">
                  <Label htmlFor="claimStatus">Change Claim Status</Label>
                  <Select 
                    value={selectedClaim.status} 
                    onValueChange={(value: ClaimStatus) => {
                      // Update the claim status
                      setClaims(prevClaims => 
                        prevClaims.map(c => 
                          c.id === selectedClaim.id 
                            ? { ...c, status: value }
                            : c
                        )
                      );
                      setSelectedClaim({ ...selectedClaim, status: value });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="submitted">Submitted</SelectItem>
                      <SelectItem value="pending">Pending Review</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="disputed">Disputed</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    Status changes are logged for audit purposes
                  </p>
                </div>
              </div>

              {/* Patient Care Report Section */}
              <div className="space-y-3 pt-4 border-t">
                <h4 className="font-semibold text-sm text-gray-700">Patient Care Report</h4>
                <p className="text-xs text-gray-500 mb-3">
                  Generate and download a comprehensive patient care report for this claim
                </p>
                <Button 
                  type="button" 
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const claimIncident = incidents.find(i => i.id === selectedClaim.incidentId);
                    if (claimIncident) {
                      setSelectedIncident(claimIncident);
                      setShowPCRGenerator(true);
                    }
                  }}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Generate Patient Care Report
                </Button>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setShowViewClaimDialog(false)}>
              Close
            </Button>
            <Button 
              type="button" 
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                // Save changes and close
                setShowViewClaimDialog(false);
              }}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Patient Care Report Generator */}
      {showPCRGenerator && selectedClaim && selectedIncident && (
        <PatientCareReportGenerator 
          incident={selectedIncident} 
          claimId={selectedClaim.id}  
          onClose={() => setShowPCRGenerator(false)}
        />
      )}
    </div>
  );
}