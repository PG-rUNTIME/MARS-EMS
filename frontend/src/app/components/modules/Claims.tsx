import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { useRole } from '@/app/contexts/RoleContext';
import { ClaimsSupervisorDashboard } from './claims-supervisor/ClaimsSupervisorDashboard';
import { ClaimsMasterList } from './claims-supervisor/ClaimsMasterList';
import { ClaimsHub } from './claims-processing/ClaimsHub';

export function Claims() {
  const { currentUser } = useRole();

  if (currentUser?.role === 'claims_supervisor') {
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

  return <ClaimsHub />;
}
