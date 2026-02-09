import { 
  CreditCard, 
  Search, 
  Download, 
  RefreshCw,
  Calendar,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  Building2,
  FileText,
  Send,
  MoreVertical,
  Eye,
  Mail,
} from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/app/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/app/components/ui/table';

interface Subscription {
  id: string;
  tenantId: string;
  tenantName: string;
  plan: 'Starter' | 'Professional' | 'Enterprise';
  status: 'active' | 'trial' | 'past_due' | 'cancelled';
  billingCycle: 'monthly' | 'annual';
  amount: number;
  currency: string;
  startDate: string;
  renewalDate: string;
  modules: string[];
  users: number;
  ambulances: number;
}

interface Invoice {
  id: string;
  tenantId: string;
  tenantName: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'overdue' | 'failed';
  items: InvoiceItem[];
}

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface Payment {
  id: string;
  tenantId: string;
  tenantName: string;
  invoiceId: string;
  date: string;
  amount: number;
  currency: string;
  method: string;
  status: 'completed' | 'pending' | 'failed';
  transactionId: string;
}

// Mock subscriptions
const mockSubscriptions: Subscription[] = [
  {
    id: 'SUB-001',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    plan: 'Enterprise',
    status: 'active',
    billingCycle: 'annual',
    amount: 24000,
    currency: 'USD',
    startDate: '2025-01-01',
    renewalDate: '2026-01-01',
    modules: ['dispatch', 'claims', 'inventory', 'documents', 'analytics'],
    users: 45,
    ambulances: 12,
  },
  {
    id: 'SUB-002',
    tenantId: 'RESCUE-001',
    tenantName: 'Rescue 24/7 Harare',
    plan: 'Professional',
    status: 'active',
    billingCycle: 'monthly',
    amount: 899,
    currency: 'USD',
    startDate: '2025-06-15',
    renewalDate: '2026-02-15',
    modules: ['dispatch', 'claims', 'inventory'],
    users: 25,
    ambulances: 6,
  },
  {
    id: 'SUB-003',
    tenantId: 'MEDICARE-001',
    tenantName: 'Medicare Emergency Services',
    plan: 'Starter',
    status: 'trial',
    billingCycle: 'monthly',
    amount: 299,
    currency: 'USD',
    startDate: '2026-01-10',
    renewalDate: '2026-02-10',
    modules: ['dispatch', 'claims'],
    users: 10,
    ambulances: 3,
  },
  {
    id: 'SUB-004',
    tenantId: 'EMCARE-001',
    tenantName: 'EMCare Bulawayo',
    plan: 'Professional',
    status: 'past_due',
    billingCycle: 'monthly',
    amount: 899,
    currency: 'USD',
    startDate: '2025-03-01',
    renewalDate: '2026-01-01',
    modules: ['dispatch', 'claims', 'inventory'],
    users: 20,
    ambulances: 5,
  },
];

// Mock invoices
const mockInvoices: Invoice[] = [
  {
    id: 'INV-001',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    invoiceNumber: 'INV-2026-001',
    issueDate: '2026-01-01',
    dueDate: '2026-01-15',
    amount: 24000,
    currency: 'USD',
    status: 'paid',
    items: [
      { description: 'Enterprise Plan - Annual', quantity: 1, unitPrice: 20000, total: 20000 },
      { description: 'Additional Users (5)', quantity: 5, unitPrice: 200, total: 1000 },
      { description: 'Premium Support', quantity: 1, unitPrice: 3000, total: 3000 },
    ],
  },
  {
    id: 'INV-002',
    tenantId: 'RESCUE-001',
    tenantName: 'Rescue 24/7 Harare',
    invoiceNumber: 'INV-2026-002',
    issueDate: '2026-01-15',
    dueDate: '2026-01-30',
    amount: 899,
    currency: 'USD',
    status: 'pending',
    items: [
      { description: 'Professional Plan - Monthly', quantity: 1, unitPrice: 799, total: 799 },
      { description: 'Additional Ambulances (1)', quantity: 1, unitPrice: 100, total: 100 },
    ],
  },
  {
    id: 'INV-003',
    tenantId: 'EMCARE-001',
    tenantName: 'EMCare Bulawayo',
    invoiceNumber: 'INV-2026-003',
    issueDate: '2026-01-01',
    dueDate: '2026-01-15',
    amount: 899,
    currency: 'USD',
    status: 'overdue',
    items: [
      { description: 'Professional Plan - Monthly', quantity: 1, unitPrice: 799, total: 799 },
      { description: 'Additional Ambulances (1)', quantity: 1, unitPrice: 100, total: 100 },
    ],
  },
];

// Mock payments
const mockPayments: Payment[] = [
  {
    id: 'PAY-001',
    tenantId: 'MARS-001',
    tenantName: 'MARS EMS Zimbabwe',
    invoiceId: 'INV-001',
    date: '2026-01-02',
    amount: 24000,
    currency: 'USD',
    method: 'Bank Transfer',
    status: 'completed',
    transactionId: 'TXN-2026-001-MARS',
  },
  {
    id: 'PAY-002',
    tenantId: 'RESCUE-001',
    tenantName: 'Rescue 24/7 Harare',
    invoiceId: 'INV-002',
    date: '2026-01-16',
    amount: 899,
    currency: 'USD',
    method: 'Credit Card',
    status: 'pending',
    transactionId: 'TXN-2026-002-RESCUE',
  },
];

const planConfig = {
  Starter: { color: 'text-blue-700', bgColor: 'bg-blue-100' },
  Professional: { color: 'text-purple-700', bgColor: 'bg-purple-100' },
  Enterprise: { color: 'text-red-700', bgColor: 'bg-red-100' },
};

const statusConfig = {
  active: { label: 'Active', color: 'text-green-700', bgColor: 'bg-green-100', icon: CheckCircle2 },
  trial: { label: 'Trial', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: Clock },
  past_due: { label: 'Past Due', color: 'text-red-700', bgColor: 'bg-red-100', icon: AlertCircle },
  cancelled: { label: 'Cancelled', color: 'text-gray-700', bgColor: 'bg-gray-100', icon: AlertCircle },
};

const invoiceStatusConfig = {
  paid: { label: 'Paid', color: 'text-green-700', bgColor: 'bg-green-100', icon: CheckCircle2 },
  pending: { label: 'Pending', color: 'text-yellow-700', bgColor: 'bg-yellow-100', icon: Clock },
  overdue: { label: 'Overdue', color: 'text-red-700', bgColor: 'bg-red-100', icon: AlertCircle },
  failed: { label: 'Failed', color: 'text-red-700', bgColor: 'bg-red-100', icon: AlertCircle },
};

export function PlatformBilling() {
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [activeTab, setActiveTab] = useState('subscriptions');
  const [upgradePlanDialog, setUpgradePlanDialog] = useState<Subscription | null>(null);
  const [viewInvoicesDialog, setViewInvoicesDialog] = useState<Subscription | null>(null);

  const filteredSubscriptions = mockSubscriptions.filter(sub => {
    const matchesSearch = 
      sub.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.tenantId.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesPlan = planFilter === 'all' || sub.plan === planFilter;
    const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;

    return matchesSearch && matchesPlan && matchesStatus;
  });

  const filteredInvoices = mockInvoices.filter(inv => {
    const matchesSearch = 
      inv.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const filteredPayments = mockPayments.filter(pay => {
    const matchesSearch = 
      pay.tenantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pay.transactionId.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  const totalMRR = mockSubscriptions
    .filter(s => s.status === 'active' && s.billingCycle === 'monthly')
    .reduce((sum, s) => sum + s.amount, 0);

  const totalARR = mockSubscriptions
    .filter(s => s.status === 'active')
    .reduce((sum, s) => {
      return sum + (s.billingCycle === 'annual' ? s.amount : s.amount * 12);
    }, 0);

  const totalOutstanding = mockInvoices
    .filter(i => i.status === 'pending' || i.status === 'overdue')
    .reduce((sum, i) => sum + i.amount, 0);

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleSendInvoice = (invoice: Invoice) => {
    console.log('Sending invoice:', invoice.invoiceNumber);
    // In production, send email
  };

  const handleDownloadInvoice = (invoice: Invoice) => {
    console.log('Downloading invoice:', invoice.invoiceNumber);
    // In production, generate PDF
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Platform Billing</h1>
            <p className="text-gray-600 mt-1">Subscription and revenue management</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
            <Button variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Revenue Stats */}
        <div className="grid grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">MRR</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(totalMRR, 'USD')}
                  </p>
                  <p className="text-xs text-green-600 mt-1">+12% from last month</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">ARR</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(totalARR, 'USD')}
                  </p>
                  <p className="text-xs text-green-600 mt-1">Annual recurring</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Subscriptions</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {mockSubscriptions.filter(s => s.status === 'active').length}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {mockSubscriptions.length} total
                  </p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Outstanding</p>
                  <p className="text-2xl font-bold text-red-600">
                    {formatCurrency(totalOutstanding, 'USD')}
                  </p>
                  <p className="text-xs text-red-600 mt-1">
                    {mockInvoices.filter(i => i.status === 'overdue').length} overdue
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Trial Conversions</p>
                  <p className="text-2xl font-bold text-gray-900">78%</p>
                  <p className="text-xs text-green-600 mt-1">+5% this quarter</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex-1 overflow-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <div className="bg-white border-b px-6">
            <TabsList>
              <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
              <TabsTrigger value="invoices">
                Invoices
                {mockInvoices.filter(i => i.status === 'overdue').length > 0 && (
                  <Badge className="ml-2 bg-red-500 text-white">
                    {mockInvoices.filter(i => i.status === 'overdue').length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 overflow-auto">
            {/* Subscriptions Tab */}
            <TabsContent value="subscriptions" className="m-0 h-full">
              <div className="p-6">
                {/* Filters */}
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search by tenant name or ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  <Select value={planFilter} onValueChange={setPlanFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Plan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Plans</SelectItem>
                      <SelectItem value="Starter">Starter</SelectItem>
                      <SelectItem value="Professional">Professional</SelectItem>
                      <SelectItem value="Enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="trial">Trial</SelectItem>
                      <SelectItem value="past_due">Past Due</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Subscriptions Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Active Subscriptions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tenant</TableHead>
                          <TableHead>Plan</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Billing</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Renewal Date</TableHead>
                          <TableHead>Users</TableHead>
                          <TableHead>Ambulances</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSubscriptions.map((sub) => {
                          const StatusIcon = statusConfig[sub.status].icon;
                          
                          return (
                            <TableRow key={sub.id}>
                              <TableCell>
                                <div>
                                  <p className="font-medium text-gray-900">{sub.tenantName}</p>
                                  <p className="text-sm text-gray-500">{sub.tenantId}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={`${planConfig[sub.plan].bgColor} ${planConfig[sub.plan].color}`}>
                                  {sub.plan}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge className={`${statusConfig[sub.status].bgColor} ${statusConfig[sub.status].color}`}>
                                  <StatusIcon className="h-3 w-3 mr-1" />
                                  {statusConfig[sub.status].label}
                                </Badge>
                              </TableCell>
                              <TableCell className="capitalize">{sub.billingCycle}</TableCell>
                              <TableCell className="font-semibold">
                                {formatCurrency(sub.amount, sub.currency)}
                              </TableCell>
                              <TableCell>{formatDate(sub.renewalDate)}</TableCell>
                              <TableCell>{sub.users}</TableCell>
                              <TableCell>{sub.ambulances}</TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setSelectedSubscription(sub)}>
                                      <Eye className="h-4 w-4 mr-2" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setViewInvoicesDialog(sub)}>
                                      <FileText className="h-4 w-4 mr-2" />
                                      View Invoices
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setUpgradePlanDialog(sub)}>
                                      <Send className="h-4 w-4 mr-2" />
                                      Upgrade Plan
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Invoices Tab */}
            <TabsContent value="invoices" className="m-0 h-full">
              <div className="p-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Invoices</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Invoice #</TableHead>
                          <TableHead>Tenant</TableHead>
                          <TableHead>Issue Date</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredInvoices.map((invoice) => {
                          const StatusIcon = invoiceStatusConfig[invoice.status].icon;
                          
                          return (
                            <TableRow key={invoice.id}>
                              <TableCell className="font-mono font-medium">
                                {invoice.invoiceNumber}
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium text-gray-900">{invoice.tenantName}</p>
                                  <p className="text-sm text-gray-500">{invoice.tenantId}</p>
                                </div>
                              </TableCell>
                              <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                              <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                              <TableCell className="font-semibold">
                                {formatCurrency(invoice.amount, invoice.currency)}
                              </TableCell>
                              <TableCell>
                                <Badge className={`${invoiceStatusConfig[invoice.status].bgColor} ${invoiceStatusConfig[invoice.status].color}`}>
                                  <StatusIcon className="h-3 w-3 mr-1" />
                                  {invoiceStatusConfig[invoice.status].label}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setSelectedInvoice(invoice)}>
                                      <Eye className="h-4 w-4 mr-2" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDownloadInvoice(invoice)}>
                                      <Download className="h-4 w-4 mr-2" />
                                      Download PDF
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleSendInvoice(invoice)}>
                                      <Mail className="h-4 w-4 mr-2" />
                                      Send to Tenant
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments" className="m-0 h-full">
              <div className="p-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Payment History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Transaction ID</TableHead>
                          <TableHead>Tenant</TableHead>
                          <TableHead>Invoice</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Method</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredPayments.map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell className="font-mono text-sm">
                              {payment.transactionId}
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium text-gray-900">{payment.tenantName}</p>
                                <p className="text-sm text-gray-500">{payment.tenantId}</p>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono">{payment.invoiceId}</TableCell>
                            <TableCell>{formatDate(payment.date)}</TableCell>
                            <TableCell className="font-semibold">
                              {formatCurrency(payment.amount, payment.currency)}
                            </TableCell>
                            <TableCell>{payment.method}</TableCell>
                            <TableCell>
                              <Badge className={
                                payment.status === 'completed' ? 'bg-green-100 text-green-700' :
                                payment.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'
                              }>
                                {payment.status === 'completed' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                {payment.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                                {payment.status === 'failed' && <AlertCircle className="h-3 w-3 mr-1" />}
                                {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Subscription Detail Dialog */}
      {selectedSubscription && (
        <Dialog open onOpenChange={() => setSelectedSubscription(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Subscription Details</DialogTitle>
              <DialogDescription>{selectedSubscription.tenantName}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Plan</p>
                  <Badge className={`${planConfig[selectedSubscription.plan].bgColor} ${planConfig[selectedSubscription.plan].color}`}>
                    {selectedSubscription.plan}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Status</p>
                  <Badge className={`${statusConfig[selectedSubscription.status].bgColor} ${statusConfig[selectedSubscription.status].color}`}>
                    {statusConfig[selectedSubscription.status].label}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Billing Cycle</p>
                  <p className="font-medium capitalize">{selectedSubscription.billingCycle}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Amount</p>
                  <p className="font-semibold text-lg">
                    {formatCurrency(selectedSubscription.amount, selectedSubscription.currency)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Start Date</p>
                  <p className="font-medium">{formatDate(selectedSubscription.startDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Renewal Date</p>
                  <p className="font-medium">{formatDate(selectedSubscription.renewalDate)}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Active Modules</p>
                <div className="flex flex-wrap gap-2">
                  {selectedSubscription.modules.map(module => (
                    <Badge key={module} variant="outline" className="capitalize">
                      {module}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Active Users</p>
                  <p className="text-2xl font-bold">{selectedSubscription.users}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Ambulances</p>
                  <p className="text-2xl font-bold">{selectedSubscription.ambulances}</p>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedSubscription(null)}>
                Close
              </Button>
              <Button>Manage Subscription</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Invoice Detail Dialog */}
      {selectedInvoice && (
        <Dialog open onOpenChange={() => setSelectedInvoice(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Invoice Details</DialogTitle>
              <DialogDescription>{selectedInvoice.invoiceNumber}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Header Info */}
              <div className="grid grid-cols-3 gap-4 pb-4 border-b">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Tenant</p>
                  <p className="font-medium">{selectedInvoice.tenantName}</p>
                  <p className="text-sm text-gray-500">{selectedInvoice.tenantId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Issue Date</p>
                  <p className="font-medium">{formatDate(selectedInvoice.issueDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Due Date</p>
                  <p className="font-medium">{formatDate(selectedInvoice.dueDate)}</p>
                </div>
              </div>

              {/* Line Items */}
              <div>
                <p className="text-sm font-medium text-gray-900 mb-3">Line Items</p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedInvoice.items.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell>{item.description}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item.unitPrice, selectedInvoice.currency)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(item.total, selectedInvoice.currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Total */}
              <div className="flex justify-end pt-4 border-t">
                <div className="text-right">
                  <p className="text-sm text-gray-600 mb-1">Total Amount</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(selectedInvoice.amount, selectedInvoice.currency)}
                  </p>
                  <Badge className={`mt-2 ${invoiceStatusConfig[selectedInvoice.status].bgColor} ${invoiceStatusConfig[selectedInvoice.status].color}`}>
                    {invoiceStatusConfig[selectedInvoice.status].label}
                  </Badge>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedInvoice(null)}>
                Close
              </Button>
              <Button variant="outline" onClick={() => handleDownloadInvoice(selectedInvoice)}>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
              <Button onClick={() => handleSendInvoice(selectedInvoice)}>
                <Mail className="h-4 w-4 mr-2" />
                Send to Tenant
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Upgrade Plan Dialog */}
      {upgradePlanDialog && (
        <Dialog open onOpenChange={() => setUpgradePlanDialog(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Upgrade Plan</DialogTitle>
              <DialogDescription>{upgradePlanDialog.tenantName}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Current Plan</p>
                  <Badge className={`${planConfig[upgradePlanDialog.plan].bgColor} ${planConfig[upgradePlanDialog.plan].color}`}>
                    {upgradePlanDialog.plan}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Status</p>
                  <Badge className={`${statusConfig[upgradePlanDialog.status].bgColor} ${statusConfig[upgradePlanDialog.status].color}`}>
                    {statusConfig[upgradePlanDialog.status].label}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Billing Cycle</p>
                  <p className="font-medium capitalize">{upgradePlanDialog.billingCycle}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Amount</p>
                  <p className="font-semibold text-lg">
                    {formatCurrency(upgradePlanDialog.amount, upgradePlanDialog.currency)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Start Date</p>
                  <p className="font-medium">{formatDate(upgradePlanDialog.startDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Renewal Date</p>
                  <p className="font-medium">{formatDate(upgradePlanDialog.renewalDate)}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Active Modules</p>
                <div className="flex flex-wrap gap-2">
                  {upgradePlanDialog.modules.map(module => (
                    <Badge key={module} variant="outline" className="capitalize">
                      {module}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Active Users</p>
                  <p className="text-2xl font-bold">{upgradePlanDialog.users}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Ambulances</p>
                  <p className="text-2xl font-bold">{upgradePlanDialog.ambulances}</p>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setUpgradePlanDialog(null)}>
                Close
              </Button>
              <Button>Upgrade Plan</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* View Invoices Dialog */}
      {viewInvoicesDialog && (
        <Dialog open onOpenChange={() => setViewInvoicesDialog(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Invoices for {viewInvoicesDialog.tenantName}</DialogTitle>
              <DialogDescription>{viewInvoicesDialog.tenantId}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Invoices Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Invoices</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Issue Date</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mockInvoices.filter(inv => inv.tenantId === viewInvoicesDialog.tenantId).map((invoice) => {
                        const StatusIcon = invoiceStatusConfig[invoice.status].icon;
                        
                        return (
                          <TableRow key={invoice.id}>
                            <TableCell className="font-mono font-medium">
                              {invoice.invoiceNumber}
                            </TableCell>
                            <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                            <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                            <TableCell className="font-semibold">
                              {formatCurrency(invoice.amount, invoice.currency)}
                            </TableCell>
                            <TableCell>
                              <Badge className={`${invoiceStatusConfig[invoice.status].bgColor} ${invoiceStatusConfig[invoice.status].color}`}>
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {invoiceStatusConfig[invoice.status].label}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => setSelectedInvoice(invoice)}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleDownloadInvoice(invoice)}>
                                    <Download className="h-4 w-4 mr-2" />
                                    Download PDF
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleSendInvoice(invoice)}>
                                    <Mail className="h-4 w-4 mr-2" />
                                    Send to Tenant
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setViewInvoicesDialog(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}