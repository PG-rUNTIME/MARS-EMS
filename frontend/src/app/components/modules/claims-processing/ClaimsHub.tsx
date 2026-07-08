import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FileText, CheckCircle2, AlertCircle, Clock, DollarSign, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { getClaimStats, onClaimsChange } from '@/app/services/claims';
import { ClaimsProcessingList } from './ClaimsProcessingList';
import { ClaimIntakeFormIntegrated } from './ClaimIntakeFormIntegrated';

export function ClaimsHub() {
  const navigate = useNavigate();
  const location = useLocation();
  const tabFromPath = location.pathname.endsWith('/intake')
    ? 'intake'
    : location.pathname.endsWith('/list')
      ? 'claims-list'
      : 'dashboard';
  const [activeTab, setActiveTab] = useState(tabFromPath);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    pendingValue: 0,
    totalValue: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  const loadStats = async () => {
    try {
      const data = await getClaimStats();
      setStats({
        total: data.total,
        pending: (data.byStatus.pending || 0) + (data.byStatus.draft || 0) + (data.byStatus.submitted || 0),
        approved: (data.byStatus.approved || 0) + (data.byStatus.paid || 0),
        pendingValue: data.pendingValue,
        totalValue: data.totalValue,
      });
    } catch {
      // Keep defaults when API unavailable
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadStats();
    const unsubscribe = onClaimsChange(loadStats);
    return unsubscribe;
  }, []);

  useEffect(() => {
    setActiveTab(tabFromPath);
  }, [tabFromPath]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'dashboard') navigate('/claims');
    else if (tab === 'claims-list') navigate('/claims/list');
    else if (tab === 'intake') navigate('/claims/intake');
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Claims Processing</h1>
        <p className="text-gray-500 mt-1">Manage medical aid claims, intake, and Health263 submissions</p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="claims-list">All Claims</TabsTrigger>
          <TabsTrigger value="intake">New Claim</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Claims', value: stats.total, icon: FileText, color: 'text-gray-900' },
              { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-orange-600' },
              { label: 'Approved / Paid', value: stats.approved, icon: CheckCircle2, color: 'text-green-600' },
              { label: 'Pending Value', value: `$${stats.pendingValue.toLocaleString()}`, icon: DollarSign, color: 'text-blue-600' },
            ].map((item) => (
              <Card key={item.label}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingStats ? (
                    <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                  ) : (
                    <div className={`text-2xl font-bold ${item.color}`}>{item.value}</div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Process workflow</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                {['Capture', 'Verify', 'Calculate', 'Review', 'Submit'].map((step, index) => (
                  <div key={step} className="flex items-center gap-2">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${index <= 2 ? 'bg-green-100 text-green-700' : index === 3 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
                      {index + 1}
                    </div>
                    <span className="font-medium text-gray-700">{step}</span>
                    {index < 4 && <span className="text-gray-300">→</span>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader><CardTitle className="text-sm">Health 263</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                  <span className="text-sm">Integrated via MARS EMS API</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Dispatch sync</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <span className="text-sm">Claims auto-created from completed incidents</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Total portfolio</CardTitle></CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">${stats.totalValue.toLocaleString()}</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="claims-list" className="mt-6">
          <ClaimsProcessingList onManualIntake={() => handleTabChange('intake')} />
        </TabsContent>

        <TabsContent value="intake" className="mt-6">
          <ClaimIntakeFormIntegrated onCreated={() => handleTabChange('claims-list')} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
